/**
 * THE SCREEN LIST for the layout-invariant sweep.
 *
 * ⚠ THIS IS THE FILE YOU EDIT. Adding a screen to the sweep is ONE entry here — not a new spec
 * file. That is the whole point: the house rules in `scripts/check-layout-invariants.mjs` are
 * product-wide, so a new surface should inherit them by being listed, not by someone remembering
 * to re-derive them after a bug.
 *
 * Entry shape:
 *   id       stable slug — it keys the baseline, so RENAMING AN ID ORPHANS ITS BASELINE ENTRIES
 *   session  which signed-in role opens it ('coach' | 'orgOwner' | 'orgAdmin' | 'platformAdmin' | 'freeCoach' | 'anon';
 *            the admin side's club and volunteer roles are listed in the runner's SESSION_FILES)
 *   path     (ctx) => url path; ctx = { orgSlug, teamId, practiceEventId, ... }
 *   ready    playwright selector that proves the screen actually RESOLVED (not an error state)
 *   scope    optional CSS selector to confine element rules to this screen's own content;
 *            defaults to the whole document
 *   skip     optional array of rule ids this screen is genuinely exempt from — each needs a reason
 *   widths   optional names of `optIn` WIDTHS this screen is ALSO swept at, on top of the
 *            universal ones — never a replacement for them. See WIDTHS at the foot of this file.
 *   storage  optional (ctx) => { localStorageKey: value } — device memory the screen must hold
 *            to show the VIEW this entry measures (a report view, a grid arrangement). The runner
 *            seeds it on the page's origin, reloads, measures, then removes it. Use it for any
 *            state the URL does not carry; without it the entry measures the default view only.
 *   interact optional async (page) => void — ONE product gesture the runner performs after the
 *            screen is ready and before it measures, for a state the URL and device memory cannot
 *            reach (a block opened in place on the practice sheet). Use the product's own doors —
 *            an accessible name, a role — never a hashed class. ⚠ A gate that never opens the
 *            thing it is meant to measure is blind inside it: the plan page's open-block fields
 *            sat unmeasured through a whole stage because every row was shut on arrival.
 *   note     why anything unusual above is true
 *   area     ADMIN SIDE ONLY (admin + volunteer entries): the Phase 0 inventory's area. Selects the
 *            admin fixture, holds the entry to END where it was sent, and is what the identity
 *            check's `--only=` filters on. A coach, free-coach or marketing entry never carries one.
 *   clock    optional (ctx) => ISO date-time — pins the page's Date for a screen whose content is
 *            ONE DAY's (the scorekeeper). The entry gets its own browser context so the pin never
 *            leaks into the screens after it.
 *   identityMask  ADMIN SIDE ONLY: selectors the identity check paints over on this screen — a
 *            live figure or a known product defect that moves an unchanged screen; each with its reason
 *   route    optional literal route folder, for `--changed`, when the path fills a dynamic
 *            segment with a word the sentinels cannot turn back into its `[segment]`
 *
 * ⚠ SESSION MATTERS. The coach portal resolves org context before coaching assignments, so opening
 * a coach screen with the org-owner session lands on "Not assigned to any teams" — a page that
 * renders fine and measures fine and is telling you nothing. The sweep treats that as a hard
 * failure rather than a pass; see LANDING_FAILURES in the runner.
 */

/**
 * @typedef {{orgSlug:string, teamId:string, practiceEventId:string, recordPracticeEventId:string, gameEventId:string, noLineupGameEventId:string,
 *            fundraiserId:string, sponsorId:string, clubBillId:string, finishedTeamId:string,
 *            receiptPlayerId:string, planTemplateId:string, lineupTemplateId:string,
 *            evalSessionId:string, opponentKey:string, measurableTypeId:string, rangeTypeId:string, skillTypeId:string,
 *            finishedYearId:string, freeTeamId?:string}} Ctx
 *
 * `freeTeamId` is the FREE coach's team (`resolveFreeCoachContext`), resolved only when a `freeCoach` entry is in the run.
 *
 * ⚠ Keep this in step with what `scripts/uat-fixture-context.mjs` actually returns. It had drifted
 * three fields behind before `finishedTeamId` joined it — nothing enforces a JSDoc typedef in plain
 * JS, so a screen can reference a context field that no longer exists and simply build a URL with
 * `undefined` in it, which renders as a 404 the sweep reports as a layout failure.
 */

/**
 * The emailed link the Continue page and the reset tap page follow, on the app's own Supabase host: both pages refuse
 * any other host and send the person on (The first look 2c). Read at call time — every runner of this list loads
 * `.env.local` through `uat-fixture-context.mjs` first. A wrong or missing host fails the entry as "did not render"
 * (its `ready` waits for the page's own button), never a quiet sweep of the screen it was sent on to.
 */
const supabaseActionLink = (type) =>
  encodeURIComponent(`${process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://missing-supabase-url.invalid'}/auth/v1/verify?token=layout-sweep&type=${type}`);

const team = (c) => `/${c.orgSlug}/coaches/teams/${c.teamId}`;
/** The team whose WORKING season has finished — see the block above `coach-season-end`. */
const finished = (c) => `/${c.orgSlug}/coaches/teams/${c.finishedTeamId}`;
/** The team with nothing to start from (Practice plans Stage 1) — see the block after `coach-practice-circuits`. */
const firstPlan = (c) => `/${c.orgSlug}/coaches/teams/${c.firstPlanTeamId}`;
/** The FREE coach's team (no organization in the address) — see the free-coach block above the admin side. */
const freeTeam = (c) => `/coaches/team/${c.freeTeamId}`;

/**
 * Open the practice sheet's FIRST block in place (stage 2, 2026-09-15). A shut block is a row whose
 * accessible name is its content behind a hidden "Open" verb; pressing it renders the block's
 * fields, chips and doors — the surface this stage redrew and the one the gate could never see.
 * Tolerant of a sheet with no blocks (an empty template): nothing to open, nothing to fail.
 */
/**
 * Open the phone bar's MORE sheet (stage 0 · A1; added by the /review of that stage, 2026-09-20):
 * the three hot tiles, the paired groups, the Team grid and the switcher had shipped with nothing
 * in this sweep able to reach them — a gate that never opens the sheet is blind inside it. The
 * bar is the product's own door: a button named "More" (its accessible name carries the unread
 * count when there is one). Above 900px the bar is not rendered and the gesture is a no-op; the
 * entry then measures the Overview it stands on, which the coach-team-hub entry already covers.
 */
/**
 * Open a pick-one pill and wait for its list WHEREVER THE PRODUCT PUTS IT at this width (layout upkeep A1, 2026-10-19).
 * At a desk the list is the panel under the pill; on a phone (≤640, since `cf450ffa`) the pill keeps its `<details>`
 * shut and raises a sheet — a `role="dialog"` named after the pill. Waiting for the panel alone timed out at 361 and
 * 390 and left both pill entries unmeasured. The list is matched by the pill's OWN label (the panel and the sheet both
 * carry it), so another dialog on the page cannot stand in for it — and the entry's `scope` is the same `pickList`, so a
 * renamed pill fails the wait loudly instead of measuring the page behind it.
 */
const pickList = (label) => `details[open] [data-pill="panel"][aria-label="${label}"], [role="dialog"][aria-label="${label}"]`;
async function openPickOnePill(page, summary, label) {
  if (await summary.count() === 0) return;
  await summary.click();
  await page.locator(pickList(label)).filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(300);
}

/**
 * "What's new" holds ONE line in an open More sheet, beside its "New" pill (Staff on a phone S1-D, 2026-12-25: at 361 and 390 the label
 * broke in two, and nothing measured it). The pill shows only for a month after an announced release, so a stand-in of its width takes its
 * place when it is not there: the row is held all year. Run by every sheet's opener below; a broken line fails the entry.
 */
async function holdWhatsNewLine(menu) {
  const broken = await menu.first().evaluate((el) => {
    const row = el.querySelector('[id$="-mob-whats-new"]');
    if (!row) return 'the sheet has no "What\'s new" row';
    const label = row.querySelector('span');
    let stand = null;
    if (!label.nextElementSibling) {
      stand = document.createElement('span');
      stand.style.cssText = `flex:none;width:${window.innerWidth <= 380 ? 33 : 38}px;margin:0 -8px 0 auto`;
      row.append(stand);
    }
    const range = document.createRange();
    range.selectNodeContents(label);
    const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    stand?.remove();
    return lines > 1 ? `"What's new" breaks onto ${lines} lines beside its "New" pill` : null;
  });
  if (broken) throw new Error(broken);
}

async function openMoreSheet(page) {
  const more = page.getByRole('button', { name: /^More\b/ }).first();
  if (await more.count() === 0 || !(await more.isVisible())) return;
  await more.click();
  const menu = page.locator('nav[aria-label="Coaches mobile navigation"] [role="menu"]');
  await menu.waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
  await holdWhatsNewLine(menu);
}

// The platform's one day arithmetic (the 13c fixture's dates float with the day it was seeded).
import { addCalendarDays } from '../lib/timezone.ts';

/**
 * Wait until no visible line reads "Loading…" or "Loading members…" (admin slice 0, 2026-09-25). The admin draws its
 * loading state as a plain text line — often UNDER the page heading (tournament Registrations draws
 * its h1, then "Loading…" where the list goes) — so a `ready` selector can release a half-drawn
 * screen, and `networkidle` can fire in the gap before the list's request starts. Tolerant: a line
 * that never goes is measured as it stands, and the sweep's findings will show it.
 */
export async function waitForNoLoading(page) {
  // Also a WORDLESS loading state (review finding, 2026-09-25): the scorekeeper's is three dots in
  // a section named "Loading games", with no text at all, so a text-only wait passed it at once.
  await page.waitForFunction(() => {
    const shown = (el) => el.getClientRects().length > 0;
    const textLine = [...document.querySelectorAll('body *')].some((el) =>
      el.childElementCount === 0 && /^\s*Loading\b[^.!?\n]{0,40}(…|\.\.\.)?\s*$/i.test(el.textContent || '') && shown(el));
    const marked = [...document.querySelectorAll('[aria-busy="true"], [aria-label^="Loading" i]')].some(shown);
    return !textLine && !marked;
  }, null, { timeout: 30_000, polling: 250 }).catch(() => {});
}

/** A phone bar's More menu, opened inside that bar: the ADMIN's (admin slice 0, 2026-09-25 — the coach gesture's twin on
 *  the admin's own bar) and the FREE coach's (`nav[data-free-coach-bar]`, 2026-10-19 — the paid bar's "Coaches mobile
 *  navigation" does not match it). Each bar renders its menu only while open, so `attached` is the open state. A no-op
 *  where the bar is not drawn; the entry then measures the page it stands on. */
const openAdminMoreSheet = (page) => openBarMoreSheet(page, 'nav[aria-label="Admin mobile navigation"]');
const openFreeMoreSheet = (page) => openBarMoreSheet(page, 'nav[data-free-coach-bar]');
async function openBarMoreSheet(page, barSel) {
  const bar = page.locator(barSel);
  const more = bar.getByRole('button', { name: /^More\b/ }).first();
  if (await more.count() === 0 || !(await more.isVisible())) return;
  await more.click();
  await bar.locator('[role="menu"]').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
  await holdWhatsNewLine(bar.locator('[role="menu"]'));
}

/**
 * Club Tier Stage 1's kit windows (screens session, 2026-09-26) — each opens a KitDialog without
 * writing anything (Save, Send and "Take it offline" are never pressed), and the entry's `scope`
 * measures the window alone. `[data-kit-dialog]` is the window's own marker (KitDialog.tsx).
 */
async function openKitDialogBy(page, locator) {
  const door = locator.first();
  if (await door.count() === 0) return;
  await door.click();
  await page.locator('[data-kit-dialog]').first().waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}
/** Board Ready Stage 7: Add an event, then Camp in Kind (only where camps are open; held, it leaves the plain window). */
async function openCampWindow(page) {
  await openKitDialogBy(page, page.getByRole('button', { name: 'Add an event', exact: true }));
  const kind = page.locator('[data-kit-dialog] #ev-kind').first();
  if (await kind.locator('option[value="camp"]').count() === 0) return;
  await kind.selectOption('camp');
  await page.waitForTimeout(300);
}
/** …and its "＋ Add a session" window, raised over it. */
async function openCampSession(page) {
  await openCampWindow(page);
  const door = page.locator('[data-kit-dialog] button:has-text("Add a session")').first();
  if (await door.count() === 0) return;
  await door.click();
  await page.locator('[data-kit-dialog][data-raised]').first().waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}
/** Start next season, then the question's first answer (Stage 14a) — so the sweep measures the list, not an empty form. */
async function openSeasonWindowMovingUp(page, locator) {
  await openKitDialogBy(page, locator);
  const choice = page.locator('[data-kit-dialog] label:has-text("The same players, moving up an age group")').first();
  if (await choice.count() === 0) return;
  await choice.click();
  await page.waitForTimeout(300);
}
/** Members › Invite. */
async function openKitInvite(page) {
  await openKitDialogBy(page, page.locator('#members-invite-btn:visible'));
}
/** Members › Invite with Head of a level chosen (Club seats Stage 3, 3B): the level field, the title and the Opens / Doesn't open
 *  box are what we measure, not an empty form. Tolerant of a club whose list lacks the choice (then the window as it opens). */
async function openKitInviteLevelHead(page) {
  await openKitInvite(page);
  const trigger = page.locator('[data-kit-dialog] #kit-invite-choice').first();
  if (await trigger.count() === 0) return;
  await trigger.click();
  await page.waitForTimeout(200);
  const option = page.locator('[role="option"]:has-text("Head of a level")').first();
  if (await option.count() === 0) return;
  await option.click();
  await page.waitForTimeout(300);
  // Several levels: pick the first, so the box (which names the level) is drawn.
  const level = page.locator('[data-kit-dialog] #kit-invite-level');
  if (await level.count()) {
    await level.selectOption({ index: 1 });
    await page.waitForTimeout(300);
  }
}
/** Members › Manage — the first board row that can be managed (the table at a desk, the row list on a phone). */
async function openKitManage(page) {
  await openKitDialogBy(page, page.locator('button[aria-label^="Manage "]:visible, table button:visible:has-text("Manage")'));
}
/** Members › an active admin's Manage › Make co-owner… (Close my account Stage 3 A, drawing 6c): the co-owner window rising
 *  over the Manage form is what we measure. Nothing inside it is pressed. Tolerant of a club with no active admin (then the
 *  Manage window, or the list, is measured). */
async function openKitCoOwner(page) {
  // The table holds the facts at every width (hidden on a phone, where the row itself is the Manage button): the first active
  // admin's name, then whichever of its two doors is showing.
  const adminRow = page.locator('tr').filter({ has: page.locator('td:text-is("Admin")') }).filter({ has: page.locator('td:text-is("Active")') }).first();
  if (await adminRow.count() === 0) return;
  const name = ((await adminRow.locator('[class*="cellTitle"]').first().textContent()) ?? '').trim();
  if (!name) return;
  await openKitDialogBy(page, page.locator(`button[aria-label="Manage ${name}"]:visible`).or(adminRow.locator('button:visible:has-text("Manage")')));
  const door = page.locator('[data-kit-dialog] button:has-text("Make co-owner")').first();
  if (await door.count() === 0) return;
  await door.click();
  await page.locator('[data-kit-dialog][data-raised]').first().waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}
/** Club seats Stage 3C: the signed-in owner's own row → Step down as owner… (the fixture club has two owners, so the full
 *  window: the two choices, the plan box and the tell line). Tries each owner row until one shows the door (only your own does). */
async function openKitStepDown(page) {
  const ownerRows = page.locator('tr').filter({ has: page.locator('td:text-is("Owner")') });
  const count = await ownerRows.count();
  for (let i = 0; i < count; i++) {
    const name = ((await ownerRows.nth(i).locator('[class*="cellTitle"]').first().textContent()) ?? '').trim();
    if (!name) continue;
    await openKitDialogBy(page, page.locator(`button[aria-label="Manage ${name}"]:visible`).or(ownerRows.nth(i).locator('button:visible:has-text("Manage")')));
    const door = page.locator('[data-kit-dialog] button:has-text("Step down as owner")').first();
    if (await door.count() === 0) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); continue; }
    await door.click();
    await page.locator('[data-kit-dialog][data-raised]').first().waitFor({ state: 'attached', timeout: 15_000 });
    await page.waitForTimeout(600);
    return;
  }
}
/** Public site › Visibility — pressing the ON switch asks first; the question is what we measure. The switch moved here from
 *  Settings with the Public site builder (2026-10-21); its row is closed on arrival, so open it first. */
async function openKitTakeOffline(page) {
  await openBuilderRow('visibility')(page);
  await openKitDialogBy(page, page.locator('button[role="switch"][aria-labelledby="site-switch-label"][aria-checked="true"]'));
}
/** Public site builder — open one of its rows (they open in place, one at a time, and a closed row is invisible to the sweep). */
function openBuilderRow(id) {
  return async (page) => {
    const head = page.locator(`#${id} > h2 button[aria-expanded="false"]`);
    if (await head.count() === 0) return;
    await head.click();
    await page.waitForTimeout(250);
  };
}

/** The question before "Always the club's look" (Public tournament pages Stage 1a, Part 2): the Look row opened and the
 *  rule's second radio picked. It asks only when a tournament has colours of its own (`.probe/stage1a-look-fixture.mjs`
 *  gives the rep club three) and saves nothing until its lime answer — Not now is never pressed here. Tolerant of a club with nothing to ask (then the row is measured). */
async function openTournamentLookQuestion(page) {
  await openBuilderRow('look')(page);
  const always = page.getByRole('radio', { name: /^Always the (club|league)'s look/ });
  // The part draws once the editor's own read is back, after the h1 the screen waits on.
  if (!(await always.first().waitFor({ timeout: 8000 }).then(() => true, () => false))) return;
  await always.first().click();
  await page.locator('[role="dialog"]').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(250);
}

/** The scorekeeper's score SHEET, raised from the first game a volunteer can still score. Opening
 *  it writes nothing — only its Save does. Tolerant of a day with nothing left to score.
 *  ⚠ The sheet is a modal DIALOG, not a `form[role="dialog"]` (since `1b1546b9`, 2026-10-07): the phone's sheet frame
 *  and the desk's centred card each carry `role="dialog"` + `aria-modal`, with the one form inside either. The old
 *  wait matched nothing at any width, so this entry went unmeasured on every run until 2026-10-19 (layout upkeep A2). */
async function openScoreSheet(page) {
  const card = page.locator('section[aria-label="Games"] button:not([disabled])').first();
  if (await card.count() === 0) return;
  await card.click();
  await page.locator('[role="dialog"][aria-modal="true"]').first().waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}

/**
 * THREE SURFACES ADMIN DESIGN CONTINUITY SLICE 5 RESTYLES THAT NO ENTRY COULD SEE (2026-09-27) — the
 * lesson of 4c, where the proof pictured only a screen's opening view. Each opens by the product's own
 * names, writes nothing, and waits on the surface itself rather than a guessed delay.
 *
 * The staff tools' ACCOUNT sheet (scorekeeper, gate, camp instructor), behind the bottom bar's last tab. The bar is drawn at
 * ≤900 (owner 2026-12-24, Staff on a phone P3; ≤640 before), so above that this is a no-op and the entry measures the page. At 768 a
 * missing bar is a FAILURE, never a no-op, on a server that has this build (its nav says "Staff sections"). Sign out is never pressed. (The bar was named
 * "Volunteer sections" until 2026-12-24; both names are asked for, so a sweep of a server built before then still opens the sheet.)
 */
async function openVolunteerAccount(page) {
  const tab = page.locator('nav:is([aria-label="Staff sections"], [aria-label="Volunteer sections"]) button[aria-haspopup="dialog"]').first();
  if (await tab.count() === 0) return;
  if (!(await tab.isVisible())) {
    const current = await page.locator('nav[aria-label="Staff sections"]').count() > 0;
    if (current && page.viewportSize().width <= 900) throw new Error('the staff tools\' bottom bar is not drawn at 900 and under');
    return;
  }
  await tab.click();
  await page.locator('[role="dialog"][aria-label="Account"]').waitFor({ state: 'attached', timeout: 15_000 });
}

/** The gate board's team SHEET (a bottom sheet portaled to <body>), opened from the first team's row.
 *  Only the sheet's arrival, payment and roster buttons write, and none is pressed. */
async function openGateTeamSheet(page) {
  // The gate's row is the kit row (Tournament admin redesign Stage 1, 2026-09-29): its own button opens
  // the team's sheet; the worded Check in beside it is a sibling, never this.
  // A phone's kit row and a desk's table name both open it (the table shows from 641px).
  const row = page.locator('li[data-row-list-row] > button[aria-haspopup="dialog"]:visible, td button[aria-haspopup="dialog"]:visible').first();
  if (await row.count() === 0) return;
  await row.click();
  await page.locator('[role="dialog"][aria-modal="true"]').first().waitFor({ state: 'attached', timeout: 15_000 });
}

/** Club seats Stage 2 (2A): a Settings row's record window, by the row's name; `edit` also presses the window's pencil. */
function openSettingsRow(name, { edit = false } = {}) {
  return async page => {
    await openKitDialogBy(page, page.locator('li[data-row-list-row] > button[aria-haspopup="dialog"]:visible').filter({ hasText: name }));
    if (!edit) return;
    const pencil = page.locator('[data-kit-dialog] button[aria-pressed="false"]').first();
    if (await pencil.count()) { await pencil.click(); await page.waitForTimeout(300); }
  };
}

/** A sponsor's window (Sponsorships › Sponsors, and a tournament-only organization's Sponsors page: one list, one window).
 *  It opens on the sponsor with the most to show where the club fixture has one (Lakeview Insurance: a tournament place
 *  and a deal, `seed-club-fixture.mjs --tournament-sponsors`), else the list's first row, else (an empty list, as the
 *  tournament-only fixture org's is on dev) the Add a sponsor window — never the page: a scope that finds no window falls
 *  back to <body>, so a fallback to the page would pass as a clean window (it did, on the first run, 2026-11-28).
 *  Opening writes nothing; only the window's Save and Remove do, and neither is pressed. */
async function openSponsorWindow(page) {
  const rows = page.locator('li[data-row-list-row] > button[aria-haspopup="dialog"]:visible');
  const named = rows.filter({ hasText: 'Lakeview Insurance' });
  const add = page.getByRole('button', { name: 'Add a sponsor', exact: true });
  await openKitDialogBy(page, await named.count() ? named : await rows.count() ? rows : add);
}

/** The "?" side panel — the help drawer a work page's header opens (lazy-loaded, portaled to <body>,
 *  sliding in from the right). Waits until the slide has finished, so nothing is measured mid-motion. */
async function openHelpDrawer(page) {
  const btn = page.locator('button[aria-haspopup="dialog"][aria-label^="Help"]:visible').first();
  if (await btn.count() === 0) return;
  await btn.click();
  const drawer = page.locator('aside[role="dialog"][aria-modal="true"]');
  await drawer.waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('aside[role="dialog"][aria-modal="true"]');
    return !!el && el.getAnimations({ subtree: true }).every((a) => a.playState !== 'running');
  }, null, { timeout: 5_000, polling: 100 }).catch(() => {});
}

/**
 * THE TOURNAMENT SCHEDULE'S OTHER SURFACES (Admin Design Continuity slice 4c, 2026-09-27; re-pointed at the
 * redesigned schedule, Tournament admin redesign Stage 3, 2026-10-09). The page opens on THE DAY (A33 — and it
 * remembers nothing between visits), so `admin-t-schedule` pictures one day's games. The timeline, the bracket, the
 * bracket editor, the two generators, the rain delay, the game window (Add game) and the health row each sit behind a
 * control; these gestures open them by the product's own names. Opening any of them writes nothing: the generators
 * write on their last step, the editor on Save, a new game on Add. A door that is not there FAILS the entry (it never
 * quietly measures the page behind it — the old stage switch's openers did exactly that once the switch was gone).
 * The playoff entries depend on the Championship keeping BOTH stages (`resolveAdminContext` in
 * `scripts/uat-fixture-context.mjs`).
 */
/** The view pill (Day · All games · Timeline · Bracket): a menu at a desk, a sheet on a phone. */
async function pickTournamentScheduleView(page, label) {
  const pill = page.locator('button[aria-label^="View:"]:visible').first();
  await pill.waitFor({ timeout: 15_000 });
  if ((await pill.getAttribute('aria-label'))?.startsWith(`View: ${label}`)) return;
  await pill.click();
  await page.locator('[role="menuitemradio"]:visible', { hasText: label }).first().click();
  // Wait on the product: the pill names the view it now shows.
  await page.locator(`button[aria-label^="View: ${label}"]:visible`).first().waitFor({ timeout: 15_000 });
}
/** One stage through the Filter ("Round robin" · "Playoffs"); the pill then reads "Filter, 1 on". Found by its NAME:
 *  on a phone the button is the sliders alone (2026-10-12), so its word is not on screen to match. */
async function filterTournamentScheduleStage(page, stage) {
  await page.locator('button[aria-haspopup="menu"][aria-label^="Filter"]:visible').first().click();
  await page.locator('[role="menuitemcheckbox"]:visible', { hasText: stage }).first().click();
  await page.keyboard.press('Escape');
  await page.locator('button[aria-label^="Filter, "]:visible').first().waitFor({ timeout: 15_000 });
}
/** A Tools row (the tools by name, A34): worded "Tools" at a desk, the bare "⋯" (named by its aria-label) on a phone.
 *  `ready` is the window it opens (the entry's own `scope`). */
async function openScheduleTool(page, item, ready) {
  await page.locator('button[aria-haspopup="menu"][aria-label="Tools"]:visible')
    .or(page.locator('button[aria-haspopup="menu"]:visible', { hasText: 'Tools' })).first().click();
  await page.locator('[role="menu"] [role="menuitem"]:visible', { hasText: item }).first().click();
  await page.locator(ready).first().waitFor({ state: 'attached', timeout: 15_000 });
}
async function openScheduleBracketEditor(page) {
  await pickTournamentScheduleView(page, 'Bracket');
  await page.locator('button:visible', { hasText: /(Edit|Build) bracket/ }).first().click();
  await page.getByText(/^Editing bracket/).first().waitFor({ timeout: 15_000 });
}
async function openScheduleAddGame(page) {
  await page.locator('button[aria-label="Add game"]:visible').first().click();
  await page.locator('[role="dialog"]').first().waitFor({ state: 'attached', timeout: 15_000 });
}
/** Add game as a playoff game waiting on an earlier one (Public tournament Stage 9, tab 3): Stage → Playoffs, Away → the
 *  first "Winner of…". At the default 9:00 a.m. on the shown day it waits for pool play or that game, so the red line
 *  stands under Day and Start and Add game is held. Nothing is saved: Add game asks, it never autosaves. */
async function openScheduleAddPlayoffGame(page) {
  await openScheduleAddGame(page);
  const dialog = page.locator('[role="dialog"]').first();
  const fieldSelect = (name) => dialog.locator('label').filter({ has: page.locator('span', { hasText: new RegExp(`^${name}$`) }) }).locator('select').first();
  await fieldSelect('Stage').selectOption('playoff');
  const away = fieldSelect('Away');
  const winner = await away.locator('optgroup[label="Winner of…"] option').first().getAttribute('value').catch(() => null);
  if (winner) await away.selectOption(winner);
}
/** The day's latest playoff game from the timeline (Stage 9, tab 2): on a phone its move sheet with Start set to 8:00
 *  a.m., before what it waits for, so the red line stands and Move is held; at a desk the click opens its window. Move
 *  is never pressed, so nothing is saved. */
async function openScheduleMoveOutOfOrder(page) {
  await pickTournamentScheduleView(page, 'Timeline');
  await filterTournamentScheduleStage(page, 'Playoffs');
  // A game that can be moved: still scheduled, and not a grey "outside the filter" block. A phone shows one field at a
  // time, so step through the fields until one has such a game.
  const movable = page.locator('[data-fit][data-state="scheduled"]:not([class*="ghost"]):visible');
  for (let i = 0; i < 8 && await movable.count() === 0; i++) {
    const next = page.getByRole('button', { name: 'Next field' });
    if (await next.count() === 0 || await next.isDisabled()) break;
    await next.click();
    await page.waitForTimeout(300);
  }
  if (await movable.count() === 0) throw new Error('No playoff game still to play on this day to move');
  // The fixture's seeded double-booking lays another game over this one, which would take a pointer click: tap it directly.
  await movable.last().dispatchEvent('click');
  const dialog = page.locator('[role="dialog"]').first();
  await dialog.waitFor({ state: 'attached', timeout: 15_000 });
  const start = dialog.locator('input[type="time"]');
  if (await start.count() > 0 && await page.getByRole('button', { name: /^Move/ }).count() > 0) await start.first().fill('08:00');
}
/** Schedule health's window, from its header button (owner 2026-10-19) — a phone's button is the bare pulse, so it is
 *  found by its spoken name ("Schedule health, …") rather than its visible words. The entry's scope measures the window alone. */
async function openScheduleHealth(page) {
  const button = page.locator('button[aria-label^="Schedule health"]:visible');
  // openKitDialogBy skips a missing door; here a missing button must fail the entry, never measure the page behind it.
  if (await button.count() === 0) throw new Error('Schedule health button not found');
  await openKitDialogBy(page, button);
}
/** The team's Payees window, from the Ledger's Tools menu (Ledger Parity round 3, D8) — and, with
 *  `firstPayee`, the first payee opened inside it. Like the import windows, a window that does not appear
 *  fails the entry rather than measuring the page behind it. The trigger is worded at a desk and the bare
 *  "⋯" (named by its aria-label) on a phone. */
async function openPayeesWindow(page, { firstPayee = false } = {}) {
  await page.locator('button[aria-haspopup="menu"][aria-label="Tools"]:visible')
    .or(page.locator('button[aria-haspopup="menu"]:visible', { hasText: 'Tools' })).first().click();
  await page.locator('[role="menu"] [role="menuitem"]:visible', { hasText: 'Payees' }).first().click();
  const room = page.locator('[role="dialog"][data-room="payees"][data-room-state="loaded"]');
  await room.waitFor({ state: 'visible', timeout: 15_000 });
  if (!firstPayee) return;
  await room.locator('tbody button[aria-haspopup="dialog"]').first().click();
  await room.getByRole('button', { name: 'Back to Payees' }).waitFor({ state: 'visible', timeout: 15_000 });
}

/** Teams' Tools → Import teams from a spreadsheet (Stage 5, E10; P1 ruled it a Tools row): the import sheet, nothing
 *  chosen. It never falls back to the page: a window that does not appear fails the entry, rather than a picture of
 *  the page passing as the window. (The identity check moves the pointer off after every opener — see
 *  `admin-identity.mjs`.) */
async function openTeamsImport(page) {
  await openScheduleTool(page, 'Import teams from a spreadsheet', '[role="dialog"]');
  await page.locator('[role="dialog"]:visible', { hasText: 'Import teams' }).first().waitFor({ state: 'visible', timeout: 15_000 });
}

// The blank plan's three doors (Practice plans Stage 1, Session 1B, 2026-12-30). ⚠ "Use this outline" SAVES a second later, and
// every entry on this team needs it blank, so the plan's write is answered here and never reaches the server.
async function pressUseThisOutline(page) {
  await page.route('**/practice-plan', (route) => (route.request().method() === 'PUT'
    ? route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }) : route.continue()));
  await page.getByRole('button', { name: 'Use this outline' }).click();
  await page.locator('[id^="block-"]').first().waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}
async function openPasteList(page) {
  await page.getByRole('button', { name: 'Type or paste a list' }).click();
  await page.getByRole('dialog', { name: 'Type or paste a list' }).waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(300);
}
async function openPasteListFilled(page) {
  await openPasteList(page);
  await page.getByRole('dialog').locator('textarea').fill('Warm-up 10\nThrowing progression\nStations: hitting, bunting, infield\n   rotate every 7 min\nBaserunning 15 min\nScrimmage');
  await page.waitForTimeout(300);
}

/** The home screen's Season setup list, opened from its chip (Practice plans Stage 1: the list gained a sixth step). */
async function openSetupList(page) {
  await page.getByRole('button', { name: /^Season setup/ }).first().click();
  await page.locator('[role="group"][aria-label="Season setup"]').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}

// The team sheet, open (stage 1 · B1): the switcher's rows, reached from the team name in the
// masthead. The name is a button only with two or more teams and only below the nav breakpoint;
// where it is plain text (a desktop, a one-team coach) there is nothing to open and the entry
// falls back to the page.
async function openTeamSheet(page) {
  const name = page.locator('header[role="banner"] button[aria-haspopup="menu"]').first();
  if (await name.count() === 0 || !(await name.isVisible())) return;
  await name.click();
  await page.locator('#coach-team-sheet').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}

/**
 * THE PLAYER PAGE'S PHONE GESTURES (phone re-evaluation stage 5, 2026-09-23). At ≤640 Details and
 * Family land as the record, and each writable section carries its own "Edit <section>" button;
 * pressing every one on the tab puts the whole form on screen for the sweep. Above 640 there is no
 * Edit (the form is already there) and this opens nothing. The roster sheet opens from the player's
 * name — a button with a menu popup INSIDE the h1, only at ≤640 with somewhere to go.
 */
async function openSectionEdits(page) {
  const edits = page.getByRole('button', { name: /^Edit / });
  const n = await edits.count();
  for (let i = 0; i < n; i++) {
    // Always the FIRST remaining one: a pressed Edit becomes "Done editing …" and leaves the set.
    const btn = page.getByRole('button', { name: /^Edit / }).first();
    if (!(await btn.isVisible())) break;
    await btn.click();
    await page.waitForTimeout(150);
  }
  if (n) await page.waitForTimeout(300);
}
async function openPlayerSheet(page) {
  // ⚖ The name ▾ is the switcher at every width since navigation Phase 5b (2026-11-12): the roster sheet at ≤900, the switch
  // list ("Players") above — either one is the open state this entry measures.
  const name = page.locator('h1 button[aria-haspopup="menu"]').locator('visible=true').first();
  if (await name.count() === 0) return;
  await name.click();
  await page.locator('#coach-player-sheet, [role="menu"][aria-label="Players"]').first().waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}
async function openCallUpShelf(page) {
  const shelf = page.locator('summary', { hasText: /^\s*Call-ups/ }).first();
  if (await shelf.count() === 0) return;
  await shelf.click();
  await page.waitForTimeout(300);
}

/**
 * THE SCHEDULE'S PHONE GESTURES (phone re-evaluation stage 2, 2026-09-21). At ≤640 the List · Week ·
 * Month switch is a glyph-only menu beside "+" ("Change view · <current>") and the list is an inner
 * scroller that opens positioned on today; above 640 the switch is the kit toolbar's toggle and the
 * page scrolls as a document. Each gesture uses whichever door the width renders.
 */
async function pickScheduleView(page, word) {
  const glyph = page.getByRole('button', { name: /^Change view · / }).first();
  if (await glyph.count() && await glyph.isVisible()) {
    await glyph.click();
    await page.getByRole('menuitemradio', { name: word, exact: true }).click();
  } else {
    const toggle = page.getByRole('button', { name: word, exact: true }).first();
    if (await toggle.count() === 0) return;
    await toggle.click();
  }
  await page.waitForTimeout(400);
}
/** The list slid up into the past — the sticky month band's ground over the rows is only real
 *  while it is pinned, and the open position pins today's; this reads April's. At every width since Club
 *  Tier 6c (the List is its own frame at a desk too). */
async function slideScheduleToTop(page) {
  await page.evaluate(() => { const s = document.querySelector('[data-schedule-scroller]'); if (s) s.scrollTop = 0; });
  await page.waitForTimeout(250);
}
/** Club Tier Stage 6a: the Venue field's list, open — the club's venues above the team's places, 44px rows. */
async function openVenueList(page) {
  const venue = page.locator('#event-venue');
  await venue.waitFor({ state: 'visible', timeout: 15_000 });
  await venue.click();
  await page.waitForTimeout(400);
}
/** Club Tier Stage 6a: house league's Add Game window, opened from the header's Add Event menu (the field and its
 *  line). Absent while the picked division has fewer than two teams, so the entry then measures the page. */
/** Club Website Stage 9C: "Poster and picture" opened from its door, measured once the page's words have been read. */
async function openShareKit(page) {
  const door = page.locator('button:visible', { hasText: 'Poster and picture' })
    .or(page.locator('button[aria-label="Poster and picture"]:visible')).first();
  await door.waitFor({ state: 'visible', timeout: 20_000 });
  await door.click();
  // The window by its title: the coaches portal keeps another modal dialog in the page.
  const dialog = page.locator('[role="dialog"][aria-modal="true"]', { hasText: 'Poster and picture' }).first();
  await dialog.waitFor({ state: 'attached', timeout: 15_000 });
  await dialog.getByText('Reading the page…').waitFor({ state: 'detached', timeout: 20_000 }).catch(() => {});
  await page.waitForTimeout(400);
}
// Staff on a phone, the floor (F-A, 2026-12-30): the forms no entry opened, so no check had read their fields. Each presses its
// own door and saves nothing. ⚠ Chat's search, message box and poll are not here: chat is paused, and its pages redirect.
const pressDoorTo = (door, title, fold) => async (page) => {
  // A tryout setup step is folded until it is pressed, but the first one to do opens itself once the steps have loaded.
  if (fold) {
    const step = page.locator('button[aria-expanded]:visible', { hasText: fold }).first();
    await step.waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(2_000);
    if (await step.getAttribute('aria-expanded') === 'false') await step.click();
  }
  const button = page.locator('button:visible', { hasText: door }).first();
  await button.waitFor({ state: 'visible', timeout: 40_000 });
  await button.click();
  await page.getByRole('dialog', { name: title }).waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(400);
};
async function openScheduleImport(page) {
  await page.locator('button[aria-haspopup="menu"][aria-label="Add Event"]:visible')
    .or(page.locator('button[aria-haspopup="menu"]:visible', { hasText: 'Add Event' })).first().click();
  await page.locator('[role="menuitem"]:visible', { hasText: 'Import a schedule' }).first().click();
  await page.getByRole('dialog', { name: 'Bring in a schedule' }).waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(400);
}
// The older coach sheets (the floor, part 4): each foot was behind a tap that no entry made. Nothing here is saved.
async function openStaffPerson(page) {
  await page.locator('button[aria-label^="Edit access for"]:visible').first().click();
  await page.locator('[role="dialog"]:visible', { hasText: 'Standard access' }).first().waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(400);
}
async function openDuesScheduleForm(page) {
  // A computer and a tablet open the player from the table's name; a phone from a card with no schedule yet.
  await page.locator('main tbody button[aria-haspopup="dialog"]:visible, main button[class*="duesCardStatic"]:visible').first().click();
  await page.locator('button:visible', { hasText: /^(Edit schedule|Set dues schedule)$/ }).first().click();
  await page.locator('button:visible', { hasText: 'Save schedule' }).first().waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(400);
}
async function openTagDeleteAsk(page) {
  await page.locator('button[aria-expanded="false"]:visible', { hasText: / yours/ }).first().click();
  await page.locator('button[aria-label^="Delete "]:visible').first().click();
  await page.locator('[role="alertdialog"]:visible').waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(300);
}
// Opening the tour retires nothing: only Skip and Done do.
async function openPortalTour(page) {
  await openSetupList(page);
  await page.locator('button:visible', { hasText: 'portal tour' }).first().click();
  await page.locator('button:visible', { hasText: 'Skip tour' }).waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(400);
}
async function openCoachingFold(page) {
  await page.locator('details:visible', { has: page.locator('[aria-label="Coaching staff"]') }).first().locator('summary').click();
  await page.getByRole('link', { name: 'View by team' }).waitFor({ state: 'visible', timeout: 10_000 });
  await page.waitForTimeout(300);
}
async function openLeagueAddGame(page) {
  const menu = page.locator('button[aria-haspopup="menu"][aria-label="Add Event"]:visible')
    .or(page.locator('button[aria-haspopup="menu"]:visible', { hasText: 'Add Event' })).first();
  if (await menu.count() === 0) return;
  await menu.click();
  const item = page.getByRole('menuitem', { name: /game/i }).or(page.locator('[role="menu"] button:visible', { hasText: /game/i })).first();
  if (await item.count() === 0) { await page.keyboard.press('Escape'); return; }
  await item.click();
  await page.locator('[role="dialog"][aria-modal="true"]').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}
/** Scheduling end to end Stage 5: a game that is on, its pencil's form, and the division's open times opened under Where.
 *  Waits for a game to open, so a fixture with no game fails the entry instead of measuring the page. */
async function openLeagueGameTimes(page) {
  const game = page.locator('[data-place-frame] button:visible', { hasText: / vs / }).first();
  await game.waitFor({ state: 'visible', timeout: 20_000 });
  await game.click();
  const dialog = page.locator('[role="dialog"][aria-modal="true"]');
  await dialog.waitFor({ state: 'attached', timeout: 15_000 });
  await dialog.getByRole('button', { name: 'Edit this game' }).click();
  await dialog.getByRole('button', { name: /^See .+ open times$/ }).click();
  await page.waitForTimeout(400);
}
/** House league's Generate games (Scheduling end to end Stage 3), from Tools. Absent from Tools while no division can be
 *  generated (b3), so the menu closes again and the entry measures the page, as openLeagueAddGame does. */
async function openLeagueGenerate(page) {
  await page.locator('button[aria-haspopup="menu"][aria-label="Tools"]:visible')
    .or(page.locator('button[aria-haspopup="menu"]:visible', { hasText: 'Tools' })).first().click();
  const item = page.locator('[role="menu"] [role="menuitem"]:visible', { hasText: 'Generate games' }).first();
  if (await item.count() === 0) { await page.keyboard.press('Escape'); return; }
  await item.click();
  await page.locator('[role="dialog"][aria-modal="true"]').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}
/** House league's Practice time (Scheduling end to end Stage 4: each team's practices under the result), from Tools, on
 *  the division the page has picked. Absent from Tools on a season that is not live, so the entry measures the page. */
async function openLeaguePracticeTime(page) {
  await page.locator('button[aria-haspopup="menu"][aria-label="Tools"]:visible')
    .or(page.locator('button[aria-haspopup="menu"]:visible', { hasText: 'Tools' })).first().click();
  const item = page.locator('[role="menu"] [role="menuitem"]:visible', { hasText: 'Practice time' }).first();
  if (await item.count() === 0) { await page.keyboard.press('Escape'); return; }
  await item.click();
  await page.locator('[role="dialog"][aria-modal="true"]').waitFor({ state: 'attached', timeout: 15_000 });
  // The window reads its time, then plans: wait for the answer (or its empty line) before measuring.
  await page.waitForTimeout(1200);
}
/** House league's time, opened by its address (`?time=1`, and `&add=1` for the form, Scheduling end to end Stage 6): the
 *  window reads its time before it draws, and the form asks for its first count. */
async function waitForLeagueTime(page) {
  await page.locator('[role="dialog"][aria-modal="true"]').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(1200);
}
/** The RSVP sheet, raised from the first attendance row of the open event sheet (C3): a dialog
 *  over a dialog, scoped so the event sheet beneath its scrim is not reported as covered. */
async function openRsvpSheet(page) {
  const row = page.locator('[role="dialog"][aria-modal="true"] button[aria-haspopup="dialog"]').first();
  await row.waitFor({ state: 'attached', timeout: 15_000 });
  await row.click();
  await page.locator('[data-rsvp-sheet] [role="dialog"]').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}

/**
 * THE LINEUP BUILDER'S PHONE GESTURES (phone re-evaluation stage 3, 2026-09-21). At ≤640 Setup is
 * one row that opens the builder's panel, the grid is one inning at a time behind a ‹ › stepper,
 * and a position is picked from a bottom sheet; above 640 none of those controls is rendered, so
 * each gesture is a no-op there and the entry measures the grid the coach-lineup-builder entry
 * already covers. Every door is the product's own — an accessible name, a role — never a class.
 */
async function openLineupSetupPanel(page) {
  const row = page.locator('button[aria-controls="lineup-setup-panel"]').first();
  if (await row.count() === 0 || !(await row.isVisible())) return;
  await row.click();
  await page.locator('#lineup-setup-panel').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}
/**
 * The "Call up a player" sheet (mig 309) — the builder's FIFTH phone drawer, and the only state in
 * which a coach ever sees the saved call-up list.
 *
 * ⚠ It is swept as its own screen for the same reason Setup and the position sheet are: a drawer is
 * a layout the resting page never shows, so nothing else in this list can see its buttons, its two
 * form rows or its docked foot. Scrolled to the foot first because the trigger is the last control
 * on the page — at 361 it starts below the fold.
 */
async function openLineupCallUpSheet(page) {
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(200);
  const btn = page.getByRole('button', { name: /Call up a player/i }).first();
  if (await btn.count() === 0 || !(await btn.isVisible())) return;
  await btn.click();
  const sheet = page.locator('[role="dialog"][aria-label="Call up a player"]');
  await sheet.waitFor({ state: 'attached', timeout: 15_000 });
  // The saved list is read when the sheet opens: until 2026-12-31 this measured the loading line.
  await sheet.locator('button:visible', { hasText: /Someone new|Call up/ }).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(400);
}
/** …and its "Someone new" form, the one face of the sheet with a foot. */
async function openLineupCallUpForm(page) {
  await openLineupCallUpSheet(page);
  const sheet = page.locator('[role="dialog"][aria-label="Call up a player"]');
  if (await sheet.locator('form').count() === 0) await sheet.getByRole('button', { name: /someone new/i }).click();
  await sheet.locator('[data-sheet-foot]').waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(300);
}
/** Inning 2, scrolled 700 — the stepper pinned under the masthead with rows moving beneath it. */
async function stepLineupToInningTwo(page) {
  const next = page.getByRole('button', { name: /^Next inning$/ }).first();
  if (await next.count() === 0 || !(await next.isVisible())) return;
  await next.click();
  await page.evaluate(() => window.scrollTo(0, 700));
  await page.waitForTimeout(400);
}
/** The position sheet, raised from the first row's pill — scoped to its dialog by the entry. */
async function openLineupPositionSheet(page) {
  const pill = page.locator('[data-lineup-inning-list] ul button[aria-haspopup="dialog"]').first();
  if (await pill.count() === 0 || !(await pill.isVisible())) return;
  await pill.click();
  await page.locator('[data-position-sheet] [role="dialog"]').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}

/**
 * Put the practice plan into EDITING first (practice plans on a phone, stage 1b, 2026-09-23): a
 * plan now opens to READ for everyone, so without this the plan, station, groups and docked
 * entries silently measured the read face — green checks over forms they never saw, and the groups
 * room (reachable only while editing) timed out at every width (caught by /review, 2026-09-24).
 * The toolbar's one door reads "Edit" while reading and "Done editing" after; it is pressed only in
 * its Edit state. Absent for a viewer, and on the template and circuit editors (always writing).
 */
async function editThePlan(page) {
  const door = page.getByTestId('edit-the-plan');
  if (await door.count() === 0 || !(await door.isVisible())) return;
  if (!/^\s*Edit\s*$/.test(await door.innerText())) return;
  await door.click();
  await page.getByTestId('edit-the-plan').filter({ hasText: 'Done editing' }).waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(200);
}

/** The first block open WHILE EDITING — the block form, not its read face (see `editThePlan`). */
async function editThenOpenFirstBlock(page) {
  await editThePlan(page);
  await openFirstBlock(page);
}

async function openFirstBlock(page) {
  const row = page.getByRole('button', { name: /^Open / }).first();
  if (await row.count() === 0) return;
  await row.click();
  // ≤640 the block opens as its own SHEET (practice plans on a phone, K2, 2026-09-23) — no in-place
  // "Close <block>" exists there, so wait on whichever presentation this width draws.
  await page.locator('[data-block-sheet], button[aria-label^="Close "]').first().waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}

/**
 * Open the Progress summary control's SHEET on a phone (development re-evaluation stage 4, G4,
 * 2026-09-16): below 640 the four selectors are one control ("… · Change ›") that opens the four
 * fields in a sheet with Done. The control is not rendered at wider widths, so the gesture is a
 * no-op there and the entry measures the desktop row of fields instead.
 */
async function openProgressSheet(page) {
  const control = page.getByRole('button', { name: /Change ›$/ }).first();
  if (await control.count() === 0 || !(await control.isVisible())) return;
  await control.click();
  await page.getByRole('dialog', { name: 'Change what Player progress shows' }).waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}

/**
 * Open the probe practice's CIRCUIT and then its first STATION (stage 3, 2026-09-15): the block
 * with stations renders the rotation strip, the station columns and the turned grid, and a column
 * opens the station as a modal with a stepper — an overlay this page's sweep had never measured.
 * The column's door is a button named by its content, ending in its "Open ›" — the one thing on
 * the page that does (a shut block row STARTS with "Open"; "+ Add a station" ends in its hint) —
 * so the probe takes the FIRST door, whichever station it is: it first named "Footwork ladder"
 * and expected it at station 1, and the fixture's stations were reordered under the owner's
 * hands within the day (the reorder pair on the columns, 2026-09-15). The modal names itself
 * "<station> — station N of M".
 */
/** The circuit OPEN while editing — on a phone its sheet with the stations as ONE list of rows
 *  (practice plans on a phone, stage 2 · S1, 2026-09-24), on a desk the card with its columns. */
/** A tournament game's own page, reached from its bracket by the state its match is in (One app C4-A). */
async function openBracketGame(page, state) {
  const match = page.locator(`[data-bracket-game][data-state="${state}"] a[href*="/schedule/"]`).first();
  await match.waitFor({ state: 'visible' });
  await Promise.all([page.waitForURL(/\/schedule\/[0-9a-f-]{36}/), match.click()]);
  await page.locator(`[data-public-game][data-state="${state}"]`).waitFor({ state: 'visible' });
}

/**
 * Open the probe practice's CIRCUIT and then its first STATION (stage 3, 2026-09-15): the block
 * with stations renders the rotation strip, the station columns and the turned grid, and a column
 * opens the station as a modal with a stepper — an overlay this page's sweep had never measured.
 * The column's door is a button named by its content, ending in its "Open ›" — the one thing on
 * the page that does (a shut block row STARTS with "Open"; "+ Add a station" ends in its hint) —
 * so the probe takes the FIRST door, whichever station it is: it first named "Footwork ladder"
 * and expected it at station 1, and the fixture's stations were reordered under the owner's
 * hands within the day (the reorder pair on the columns, 2026-09-15). The modal names itself
 * "<station> — station N of M".
 */
/** The circuit OPEN while editing — on a phone its sheet with the stations as ONE list of rows
 *  (practice plans on a phone, stage 2 · S1, 2026-09-24), on a desk the card with its columns. */
async function openCircuit(page) {
  await editThePlan(page);
  const row = page.getByRole('button', { name: /^Open Skills circuit/ }).first();
  if (await row.count() === 0) return false;
  await row.click();
  await page.locator('[data-station-door]').first().waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
  return true;
}

async function openCircuitStation(page) {
  if (!(await openCircuit(page))) return;
  // The station's door by its marker: the phone row says no "Open ›" (stage 2 · S1), the desk
  // column still does — the marker is the one thing both carry (`openCircuit` waited for it).
  await page.locator('[data-station-door]').first().click();
  await page.getByRole('dialog', { name: /station 1 of/ }).waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}

/**
 * Run practice's STATION and STOP (practice plans on a phone, stage 3, 2026-09-25): the list's first
 * station row — a station, or the list's first block row — a plain stop with its headed lines. The
 * run writes nothing (D4), so these are safe on the shared fixture. On a phone the run is a full
 * screen of its own (stage 3b) — an `aria-modal` dialog the sweep measures alone — with its foot
 * below the words; `…Scrolled` goes half a screen into its words, where the pinned head and the
 * foot must still stand clear of them.
 */
async function openRunRow(page, face) {
  const row = page.locator(`[data-testid="run-outline"] [data-face="${face}"]`).first();
  if (await row.count() === 0) return false;
  await row.click();
  // The control that moves the run on — a phone's foot and a computer's row alike ("Next block: …"
  // on a phone's arrow) — by its role, never a hashed class (the header's contract).
  await page.getByRole('button', { name: /Rotate now|Next block/ }).first().waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
  return true;
}
async function openRunStationScrolled(page) {
  if (!(await openRunRow(page, 'station'))) return;
  // The phone's words scroll inside the run's own screen; a computer's, the window. INSTANT:
  // `html { scroll-behavior: smooth }` animates a scripted window scroll, and a measure taken
  // mid-animation reads a position the page is still moving through.
  await page.evaluate(() => {
    const own = document.querySelector('[data-run-scroll]');
    (own ?? window).scrollBy({ top: Math.round((own?.clientHeight ?? window.innerHeight) / 2), behavior: 'instant' });
  });
  await page.waitForTimeout(100);
}
/** The run screen's shared settings — the list and the screens behind its rows. */
const RUN_SCREEN = {
  session: 'coach',
  path: (c) => `${team(c)}/practice/${c.practiceEventId}/run`,
  ready: 'h1',
  skip: ['tap-floor'],
  note: 'The field screen sets its OWN, HIGHER floor (56px) and is held to it by practice-run-layout.spec.ts — the list, the stops and the stations alike, the phone foot at the words\' top, half-way and end. Re-checking the 44px floor here would be weaker, not stronger.',
};

/**
 * DOCK the library beside the sheet (stage 4, L5, 2026-09-16) — the toolbar's quiet "Library" toggle,
 * rendered only from a 1,156px working column up (1440 here) and only once blocks exist. At every
 * narrower width the toggle is absent by design, so the gesture is a no-op and the entry measures
 * the sheet alone — which is the honest answer at those widths. Docked, the pair is the sheet at
 * 816 and the panel at 320: its search box, chips, rows with a grip and Add, and "+ New drill".
 */
async function dockLibrary(page) {
  await editThePlan(page);
  const toggle = page.getByTestId('library-toggle');
  if (await toggle.count() === 0 || !(await toggle.isVisible())) return;
  if ((await toggle.getAttribute('aria-pressed')) !== 'true') await toggle.click();
  await page.getByTestId('library-panel').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}

/**
 * Open the OBSERVATION DIALOG on a session's skill row (phone re-evaluation stage 4 · E3,
 * 2026-09-22) — the screen a coach touches twelve times in a session, and the one the sweep had
 * never seen. It had a 33px Save and a 33px Cancel floating mid-panel over 392px of dead space,
 * above a 37px select, and nothing caught it: every walk and every entry measured the PAGE and not
 * the dialog behind its rows. The same shape as stage 3 reading the recap's door instead of the
 * console's. A blind spot closes by being LISTED, which is what this entry is for.
 *
 * The door is the product's own: pick the SKILL chip (a test's rows are attempt boxes, not doors),
 * then take the first row that still needs recording. ⚠ At ≤640 the row IS the door (E2), so the
 * gesture lands on the row; above it, on the row's own "Record an observation ›". One selector
 * covers both, because the marker moved ONTO the row rather than changing its name.
 */
async function openObservationDialog(page) {
  // The chips are a dropdown at ≤640 and a row of pills above it — take whichever this width draws.
  const select = page.locator('select').filter({ hasText: 'Sets feet' }).first();
  if ((await select.count()) > 0 && (await select.isVisible())) {
    const labels = await select.locator('option').allInnerTexts();
    const at = labels.findIndex((t) => /Sets feet/.test(t));
    if (at >= 0) await select.selectOption({ index: at });
  } else {
    const chip = page.getByRole('tab', { name: /Sets feet/ }).first();
    if ((await chip.count()) === 0) return;
    await chip.click();
  }
  await page.waitForTimeout(400);
  const door = page.locator('[data-observation-door]').first();
  if ((await door.count()) === 0) return;
  await door.click();
  await page.getByRole('dialog').waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(400);
}

/**
 * The session SCROLLED, with the count bar DOCKED (phone re-evaluation stage 4 · E4, 2026-09-22) —
 * a state the sweep has never had. The bar is `position: sticky`, so at rest on a short page and at
 * the page's very END it sits in normal flow: measuring only those two says nothing about the state
 * a coach is actually in. ⚠ And it must NOT scroll to the end, because that is exactly what
 * unsticks a sticky bar — it is how the game-day console's own hit-tests missed a real defect. Half
 * a viewport is a scroll position a coach genuinely reaches with the bar pinned.
 */
async function scrollSessionWithDock(page) {
  const select = page.locator('select').filter({ hasText: 'Sets feet' }).first();
  if ((await select.count()) > 0 && (await select.isVisible())) {
    const labels = await select.locator('option').allInnerTexts();
    const at = labels.findIndex((t) => /Sets feet/.test(t));
    if (at >= 0) await select.selectOption({ index: at });
  }
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollBy(0, Math.round(window.innerHeight / 2)));
  await page.waitForTimeout(400);
}

/** The circuit open and its GROUPS ROOM up (stage 3 revision, D9): the draw row, the pool column,
 *  the group columns with their chips, name boxes and bins, the foot's "+ Add a group" and Done. */
async function openCircuitGroups(page) {
  await editThePlan(page);
  const row = page.getByRole('button', { name: /^Open Skills circuit/ }).first();
  if (await row.count() === 0) return;
  await row.click();
  const door = page.getByRole('button', { name: /^(Edit groups|Draw the groups) ›$/ }).first();
  await door.waitFor({ state: 'attached', timeout: 15_000 });
  await door.click();
  await page.getByRole('dialog', { name: /^Groups — / }).waitFor({ state: 'attached', timeout: 15_000 });
  await page.waitForTimeout(300);
}

/** A follower's Scores answer (`ScoresPayload`), one game in each state, for `one-app-scores-follower`. */
const FOLLOWER_SCORES = (() => {
  const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const at = { orgSlug: 'club', tournamentSlug: 'cup', tournamentName: 'Bronte Harbour Invitational 2027', teamId: 't', gameId: 'g', reason: 'following' };
  const game = (n, state, my, opp, over = {}) => ({
    ...at, key: `${n}${state}`, teamName: 'Milton Mustangs 15U', opponentName: 'Oakville Otters 15U AAA', matchup: 'vs Oakville Otters 15U AAA',
    href: '/club/cup/schedule/g', state, live: state === 'live', myScore: my, oppScore: opp, date: day(n), dayOffset: n,
    dayLabel: n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'Dec 12', timeLabel: '11:00 a.m.', location: 'Bronte Park — Field 1', sortMs: n, ...over,
  });
  const event = (key, name, reason, over = {}) => ({
    key, name, reason, orgSlug: 'club', tournamentSlug: 'cup', href: '/club/cup', logoUrl: null, group: 'upcoming', fragment: '1 today', caption: '1 game today', liveCount: 0, sortMs: 1, ...over,
  });
  return {
    signedIn: true, today: day(0), liveCount: 1,
    events: [
      event('a', 'Bronte Harbour Invitational 2027', 'coach', { group: 'live', liveCount: 3, fragment: '3 live', caption: '3 games live' }),
      event('b', 'Milton Spring Classic', 'official'), event('c', 'Guelph Royal City Showcase', 'following'), event('d', 'Halton Hills Cup', 'following'), event('e', 'Burlington Open', 'following'),
    ],
    orgTiles: [{ key: 'org:x', orgSlug: 'x', orgName: 'Milton Minor Softball Association', href: '/x', logoUrl: null, fragment: 'Live now', caption: 'Live now: Fall Ball', live: true }],
    games: [
      game(0, 'live', 4, 2), game(0, 'noScore', null, null), game(0, 'upcoming', null, null, { teamName: 'Burlington Bulls 13U' }), game(1, 'upcoming', null, null),
      game(9, 'upcoming', null, null), game(-1, 'final', 12, 10), game(-2, 'unofficial', 2, 4), game(-12, 'final', 3, 3),
    ],
  };
})();


export const SCREENS = [
  // ── The portal's own front doors ────────────────────────────────────────────
  {
    id: 'coach-overview',
    session: 'coach',
    path: (c) => `/${c.orgSlug}/coaches`,
    ready: 'h1',
  },
  {
    id: 'coach-team-hub',
    session: 'coach',
    path: team,
    ready: 'h1',
  },
  // The More sheet, open (stage 0 · A1): sixteen doors the bar's own gesture reaches and nothing
  // else does. Scoped to the open sheet so the scrimmed page beneath is not reported as hidden
  // under it; where the bar does not render (above 900) the scope matches nothing and the entry
  // falls back to the page — the same Overview coach-team-hub measures.
  {
    id: 'coach-team-hub-more',
    session: 'coach',
    path: team,
    ready: 'h1',
    interact: openMoreSheet,
    scope: 'nav[aria-label="Coaches mobile navigation"] [role="menu"]',
  },
  // The team sheet, open (stage 1 · B1) — the switcher's rows, scoped to the open sheet. Where the
  // name is plain text (above 900, or a one-team coach) the scope matches nothing and the entry
  // falls back to the page — the same Overview coach-team-hub measures, as coach-team-hub-more does.
  {
    id: 'coach-team-hub-switcher',
    session: 'coach',
    path: team,
    ready: 'h1',
    interact: openTeamSheet,
    scope: '#coach-team-sheet',
  },
  {
    id: 'coach-notifications',
    session: 'coach',
    path: (c) => `/${c.orgSlug}/coaches/notifications`,
    ready: 'h1',
  },
  {
    id: 'coach-billing',
    session: 'coach',
    path: (c) => `/${c.orgSlug}/coaches/billing`,
    ready: 'h1',
    note: 'Existing club-coach session measures the locked billing host. The standalone owner body needs its own owner walk; this fixture must not claim to measure it.',
  },
  // The third off-team page with a phone bar (Staff on a phone P4, 2026-12-24). A club coach reads "Already part of a club"; the
  // standalone head coach's form and request cards need the owner walk.
  { id: 'coach-join-a-club', session: 'coach', path: (c) => `/${c.orgSlug}/coaches/link-org`, ready: 'h1' },
  {
    id: 'coach-help',
    session: 'coach',
    path: (c) => `/${c.orgSlug}/coaches/help`,
    ready: 'h1',
  },
  // The coaches' "?" side panel, open — from the team's Schedule. It follows the Warm / Dark setting since
  // the Admin Design Continuity release (2026-09-28; it portals outside the shell and was always dark
  // before), so it is measured in its own right, scoped to the panel.
  {
    id: 'coach-help-drawer',
    session: 'coach',
    path: (c) => `${team(c)}/schedule`,
    ready: 'h1',
    interact: openHelpDrawer,
    scope: 'aside[role="dialog"][aria-modal="true"]',
  },

  // ── The week ────────────────────────────────────────────────────────────────
  { id: 'coach-schedule',    session: 'coach', path: (c) => `${team(c)}/schedule`,    ready: 'h1' },
  // The event sheet open on its Attendance tab — a FIELD surface (phone re-evaluation stage 0 · A4):
  // the Overview's chips already deep-link here, so the sweep can too. Measures the sheet's sticky
  // header (the autosave word lives there since A3) and the list's type floor.
  // Scoped to the open slide-over: the page behind it is what the sheet covers, and measuring its
  // rows as "hidden behind chrome" reports the sheet doing its job.
  // ⚠ SCOPED BY ITS DECLARATION, NOT A CLASS. The scope used to be `[class*="slideOverScrim"]` —
  // a class whose rule was retired on 2026-07-28 and whose reference therefore rendered as the word
  // "undefined", so the selector matched nothing and the sweep FELL BACK TO THE WHOLE PAGE for
  // seven weeks (a non-matching scope is silently `document.body` — see `measure`). Found by
  // `check:css-selectors` direction C, 2026-09-21. The sheet declares itself a modal dialog; a
  // scope on that declaration cannot go stale the way a class name can.
  { id: 'coach-schedule-attendance', session: 'coach', ready: '[data-field-floor]', scope: '[role="dialog"][aria-modal="true"]',
    path: (c) => `${team(c)}/schedule?event=${c.gameEventId}&tab=attendance` },
  // The list slid to the top (stage 2 · C1): at ≤640 the list opens positioned on today inside its
  // own scroller, so the plain entry above reads the September band pinned; this one reads April's
  // — the sticky ground over the rows, and the rows the open position never shows. Above 640 the
  // gesture is a no-op and the entry measures the same page `coach-schedule` does.
  { id: 'coach-schedule-past', session: 'coach', path: (c) => `${team(c)}/schedule`, ready: 'h1', interact: slideScheduleToTop },
  // Week and Month (stage 2 · C2) — never swept before this stage (the 32px ‹ › arrows and the
  // 10px month chips sat in no baseline because nothing opened them). The gesture is the width's
  // own switch: the glyph menu at ≤640, the toolbar's toggle above.
  { id: 'coach-schedule-week', session: 'coach', path: (c) => `${team(c)}/schedule`, ready: 'h1', interact: (p) => pickScheduleView(p, 'Week') },
  { id: 'coach-schedule-month', session: 'coach', path: (c) => `${team(c)}/schedule`, ready: 'h1', interact: (p) => pickScheduleView(p, 'Month') },
  // The RSVP sheet (stage 2 · C3) — one player's attendance from the foot of the screen, scoped to
  // its own dialog (the way `coach-team-hub-switcher` scopes to its sheet).
  { id: 'coach-schedule-rsvp', session: 'coach', ready: '[data-field-floor]', scope: '[data-rsvp-sheet] [role="dialog"]', interact: openRsvpSheet,
    path: (c) => `${team(c)}/schedule?event=${c.gameEventId}&tab=attendance` },
  // Club Tier Stage 6a — Add Practice by its address: the ONE Venue field (Venue, then the sport's word, on one
  // row; stacked on a phone) and its line; then the same form with the Venue list open.
  { id: 'coach-schedule-add', session: 'coach', ready: '[role="dialog"][aria-modal="true"]', scope: '[role="dialog"][aria-modal="true"]',
    path: (c) => `${team(c)}/schedule?add=practice` },
  { id: 'coach-schedule-add-venue-list', session: 'coach', ready: '[role="dialog"][aria-modal="true"]', scope: '[role="dialog"][aria-modal="true"]',
    path: (c) => `${team(c)}/schedule?add=practice`, interact: openVenueList },
  { id: 'coach-schedule-import', session: 'coach', ready: 'h1', scope: '[role="dialog"][aria-modal="true"]',
    path: (c) => `${team(c)}/schedule`, interact: openScheduleImport },
  /* ⚠ ATTENDANCE MOVED INTO THE INSIGHTS PORTAL (P1, 2026-08-18) — `/attendance` is now a permanent
     redirect, and this entry addresses the TAB. It stays here rather than moving down to the
     Insights block because what it measures is unchanged: the densest table in the week's work, at
     361px. Its id is deliberately unchanged too, so the baseline it already owns still applies. */
  { id: 'coach-attendance',  session: 'coach', path: (c) => `${team(c)}/history?section=attendance`, ready: 'h1' },
  /**
   * ⚠⚠ **THE SAME TAB WITH A ROW OPEN — and it needs its own entry because a drill-in that arrives
   * CLOSED is invisible to this sweep.** The runner opens a URL and measures what renders; it cannot
   * click. The receipts list, its date/kind lines and the "every one of these falls on a …" note
   * would never be measured at any width without this, which is the trap OWNER_QA_LEDGER §58
   * records against this exact portal.
   *
   * ⚠ `receiptPlayerId` resolves to the ONE fixture player the seeder gives absences to — across a
   * practice run AND a game, all on the same weekday. Pointed at anyone else this would open onto
   * "nothing missed", measure the empty state, and report it as coverage.
   */
  { id: 'coach-attendance-receipts', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/history?section=attendance&player=${c.receiptPlayerId}` },
  { id: 'coach-roster',      session: 'coach', path: (c) => `${team(c)}/roster`,      ready: 'h1' },
  // The roster with its Call-ups shelf OPEN (stage 5, §11.7) — the third collapsed shelf (mig 309)
  // was never opened by any entry, so its rows were unmeasured. Tolerant of a season with no
  // call-ups: no shelf, nothing to open, the entry re-measures the roster.
  { id: 'coach-roster-callups', session: 'coach', path: (c) => `${team(c)}/roster`, ready: 'h1',
    interact: openCallUpShelf },
  // Club Tier Stage 14 S3 (tabs 3–4): Add Player with its two door lines, and the past-player picker (the 640 window)
  // opened from the second. Nothing is pressed that writes; a team with no earlier season measures the empty state.
  { id: 'coach-roster-add-player', session: 'coach', path: (c) => `${team(c)}/roster`, ready: 'h1',
    interact: (page) => openKitDialogBy(page, page.locator('button:has-text("Add Player"):visible')), scope: '[data-kit-dialog]' },
  { id: 'coach-roster-past-players', session: 'coach', path: (c) => `${team(c)}/roster`, ready: 'h1',
    interact: async (page) => {
      await openKitDialogBy(page, page.locator('button:has-text("Add Player"):visible'));
      const door = page.locator('[data-kit-dialog] button:has-text("Bring back a past player")').first();
      if (await door.count() === 0) return;
      await door.click();
      await page.locator('[data-kit-dialog]', { hasText: 'Bring back a past player' }).first().waitFor({ state: 'attached', timeout: 15_000 });
      await page.waitForTimeout(800);
    }, scope: '[data-kit-dialog]' },
  { id: 'coach-lineups',     session: 'coach', path: (c) => `${team(c)}/lineups`,     ready: 'h1' },
  // The Templates tab is a real address since the hub was brought level with the Practice plans
  // room (2026-09-18); before that it was page state and was never swept at any width.
  { id: 'coach-lineups-templates', session: 'coach', path: (c) => `${team(c)}/lineups?section=templates`, ready: 'h1' },
  { id: 'coach-depth-chart', session: 'coach', path: (c) => `${team(c)}/depth-chart`, ready: 'h1' },

  /**
   * ⚠⚠ SIX DRILL-INS JOINED THE SWEEP ON 2026-08-26 (back-in-header spread), and the reason is
   * the durable part: they were not skipped-with-a-reason, they were ABSENT — a player's profile,
   * the lineup builder, a lineup template, a plan template, an evaluation session and an
   * opponent's page had NEVER been rendered by this check. Three of them had no fixture row to
   * open at all until that pass seeded one. An absent screen reads as coverage from every
   * direction: nothing in the list says it is missing, and the run reports green.
   *
   * **The pass that found them put a NEW CONTROL on every one of them.** Its own build prompt
   * asserted "every one of these is a page or a sub-view, so the sweep CAN see all of them" —
   * true of the mechanism, false of the list, which is exactly the gap this comment exists to
   * stop reopening. ⚠ Before claiming a sweep covers a family of screens, LIST them.
   */
  /* ⚠ FIVE TABS, EACH ITS OWN SCREEN (roster + player page review, 2026-09-13). `coach-player` is
     the bare address, which now lands on Details; the other four tabs are addressed screens
     because each is a different body (a form; the season's figures; the development section;
     the notes timeline; the family form) and a sweep that measured only the landing tab would
     report green over four unmeasured ones. */
  { id: 'coach-player',          session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}` },
  { id: 'coach-player-season',   session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}?tab=season` },
  { id: 'coach-player-skills',   session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}?tab=skills` },
  { id: 'coach-player-notes',    session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}?tab=notes` },
  { id: 'coach-player-family',   session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}?tab=family` },
  /* ⚠⚠ THE EDIT STATES — the LOAD-BEARING half of stage 5's sweep (phone re-evaluation stage 5 ·
     F1/F4, owner ruling 2026-09-23). At ≤640 Details and Family now LAND as the record, and the
     form — with roughly twenty baselined sub-floor controls (35px inputs, 30px position chips, the
     26px star, 37px selects) — sits behind each section's Edit. The sweep visits a screen as it
     lands, so without these entries those controls would leave the baseline: not fixed, UNSEEN.
     `COACH_TOUCH_TARGET_DEBT_PLAN.md` forbids exactly that ("converts a visible problem into an
     invisible decision"); hiding them behind a visit is the same move. These keep every one of them
     measured, in the state a coach actually meets it. Above 640 there is no Edit (the form already
     shows) and the gesture is a no-op, so the entry re-measures the landing form. */
  { id: 'coach-player-edit',     session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}`,
    interact: openSectionEdits },
  { id: 'coach-player-family-edit', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}?tab=family`,
    interact: openSectionEdits },
  // The player switcher, open (stage 5 · F2; navigation Phase 5b) — at ≤900 the roster sheet, the team sheet's twin; above 900 the
  // switch list under the strip's name. Scoped to whichever is open.
  { id: 'coach-player-switcher', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}`,
    interact: openPlayerSheet,
    scope: '#coach-player-sheet, [role="menu"][aria-label="Players"]' },
  { id: 'coach-lineup-builder',  session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/lineups/${c.gameEventId}` },
  // The builder's phone states (phone re-evaluation stage 3, 2026-09-21): a game with no lineup
  // (the Setup row in the primary tone), the setup panel open, inning 2 scrolled so the pinned
  // stepper is read, and the position sheet open (scoped to its dialog — the page beneath its
  // scrim is the builder entry's). Above 640 the gestures are no-ops and the entries measure the
  // grid the builder entry already covers.
  { id: 'coach-lineup-builder-new', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/lineups/${c.noLineupGameEventId}` },
  // ⚠ SCOPED TO THE DRAWER, as the position sheet is (D12, 2026-09-22). The setup panel became
  // a bottom drawer with a SCRIM, so every control on the page behind it is now deliberately
  // unreachable — 53 'hidden-behind-chrome' findings that are the modal working, not a defect.
  // The screen exists to measure the drawer; the page behind it is measured by
  // `coach-lineup-builder`, which is the same page with nothing open.
  { id: 'coach-lineup-builder-setup', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/lineups/${c.gameEventId}`, interact: openLineupSetupPanel,
    scope: '#lineup-setup-panel' },
  { id: 'coach-lineup-builder-inning', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/lineups/${c.gameEventId}`, interact: stepLineupToInningTwo },
  { id: 'coach-lineup-builder-position', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/lineups/${c.gameEventId}`, interact: openLineupPositionSheet,
    scope: '[data-position-sheet] [role="dialog"]' },
  { id: 'coach-lineup-builder-callup', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/lineups/${c.gameEventId}`, interact: openLineupCallUpSheet,
    scope: '[role="dialog"][aria-label="Call up a player"]' },
  { id: 'coach-lineup-builder-callup-new', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/lineups/${c.gameEventId}`, interact: openLineupCallUpForm,
    scope: '[role="dialog"][aria-label="Call up a player"]' },
  { id: 'coach-lineup-template', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/lineups/templates/${c.lineupTemplateId}` },

  // ── Player development (restructured 2026-07-31, QA pending) ────────────────
  // The bare address is the OVERVIEW since re-evaluation stage 0 (2026-09-14); Sessions is a tab.
  { id: 'coach-development',           session: 'coach', path: (c) => `${team(c)}/development`,           ready: 'h1' },
  { id: 'coach-development-sessions',  session: 'coach', path: (c) => `${team(c)}/development?section=sessions`, ready: 'h1' },
  // Drills and Plan templates MOVED under Practice plans as tabs (re-evaluation stage 0, D5,
  // 2026-09-14); the ids are kept so the baseline's keys carry over (the board precedent below).
  { id: 'coach-development-drills',    session: 'coach', path: (c) => `${team(c)}/practice?section=drills`,    ready: 'h1' },
  // Phase 1 (2026-09-12): three views on one screen. The board's page redirects into Players;
  // the id is kept so the baseline's keys carry over. Metrics and its editor are new screens.
  // ⚰ `coach-development-board` (the hub's Players tab) went with the tab — re-evaluation stage 4,
  //    G1, 2026-09-16: the roster table's one home is Insights → Coverage (`coach-history-development`).
  { id: 'coach-development-metrics',   session: 'coach', path: (c) => `${team(c)}/development?section=metrics`, ready: 'h1' },
  // A metric's definition is a SHEET over the Metrics tab (re-evaluation stage 1, 2026-09-14) — the
  // two ids keep their names and measure the hub with the sheet open (`?edit=`); `ready` waits
  // for the sheet's form.
  { id: 'coach-development-metric-new', session: 'coach', path: (c) => `${team(c)}/development?section=metrics&edit=new`, ready: '[role="dialog"] form' },
  { id: 'coach-development-metric',    session: 'coach', ready: '[role="dialog"] form',
    path: (c) => `${team(c)}/development?section=metrics&edit=${c.measurableTypeId}` },
  { id: 'coach-development-templates', session: 'coach', path: (c) => `${team(c)}/practice?section=templates`, ready: 'h1' },
  // Two more of the six — see the block above `coach-player`.
  { id: 'coach-development-template', session: 'coach', ready: '[data-room="plan-template"][data-room-state="loaded"]',
    path: (c) => `${team(c)}/practice/templates/${c.planTemplateId}`,
    // The template's block, open — the same block with no clock and no people (stage 2).
    interact: openFirstBlock },
  { id: 'coach-development-session',  session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/development/sessions/${c.evalSessionId}` },
  {
    // THE OBSERVATION DIALOG, OPEN (phone stage 4 · E3, 2026-09-22). See `openObservationDialog`
    // for why this was a blind spot: the dialog a coach taps twelve times a session held the worst
    // tap floors in the portal and no entry had ever opened it.
    id: 'coach-development-session-observation', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/development/sessions/${c.evalSessionId}`,
    interact: openObservationDialog,
  },
  {
    // THE SESSION SCROLLED, WITH THE COUNT BAR DOCKED (phone stage 4 · E4, 2026-09-22): a sticky
    // bar measured only at rest and at the page's end is a bar nobody measured. Half a viewport in.
    id: 'coach-development-session-docked', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/development/sessions/${c.evalSessionId}`,
    interact: scrollSessionWithDock,
  },
  // Phase 2 (2026-09-13): the scoped session — one field per attempt, Saved / Not assessed /
  // Not recorded rows, a player outside the scope, a corrected attempt — every state the grid has.
  { id: 'coach-development-session-scoped', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/development/sessions/${c.scopedSessionId}` },
  // The player's Skills & goals tab, opened on each of its TWO views by the address (the sweep
  // cannot click; `?section=development&view=` is the product's own door) — re-evaluation stage 3
  // (2026-09-15): Goals with the one goal open in place (it opens by itself), Results with the
  // sprint's row opened by the address, and the Previous-seasons fold opened by the old `archive`
  // address (Devon is linked to his 2025 row). The Observations view is gone — a `view=observations`
  // address lands on the Notes tab, which `coach-player-notes` already measures.
  { id: 'coach-player-development-goals', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}?section=development&view=goals` },
  { id: 'coach-player-development-results', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}?section=development&view=results&metric=${c.measurableTypeId}` },
  { id: 'coach-player-development-archive', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}?section=development&view=archive` },
  { id: 'coach-development-handout', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/roster/${c.receiptPlayerId}/development/handout` },

  // ── Practice plans (Phase 4 slice 1a/1b/2, QA pending) ──────────────────────
  // The hub (2026-08-15) — the list of practices and what still needs a plan. Added with the
  // screen itself: a new coach page that no rendered check addresses is a page whose sideways
  // scroll and tap floors nobody has ever looked at.
  { id: 'coach-practice-plans', session: 'coach', path: (c) => `${team(c)}/practice`, ready: 'h1' },
  {
    id: 'coach-practice-plan',
    session: 'coach',
    path: (c) => `${team(c)}/practice/${c.practiceEventId}`,
    // The sheet marks itself loaded once the plan GET has resolved (stage 1: blocks are closed
    // rows on arrival, so no input exists to wait on; the h1 renders before the load).
    ready: '[data-room="practice-plan"][data-room-state="loaded"]',
    // Then the first block is opened in place — the probe practice's written warm-up (six players,
    // two coaching points): the clock row's chips, the two fields, the Players line, the doors.
    // The blind spot stage 1's review recorded; closed at stage 2. Edited first (stage 1b): the
    // plan opens to read, and this entry is the block FORM.
    interact: editThenOpenFirstBlock,
  },
  {
    // THE HEAD OF THE PAGE, nothing open (practice plans on a phone, stage 4 · N1–N4, 2026-09-25):
    // the toolbar (and above 640 the sent line — on a phone the last send moved into the send sheet,
    // owner 2026-09-25; Edit takes the aged probe practice off its record face), the sheet's head as one door to the schedule
    // (where + arrival on a phone), the goal, the timeline, and About UNDER it on a phone. Every other
    // plan entry opens something over this, so the head itself had never been swept at rest.
    // ⚠ The fixture carries no scouting book for a game this week and names nobody's linked tag, so
    // the scouting row and "You're on" are NOT seen here — probed instead (.probe/pp-head-measure.mjs).
    id: 'coach-practice-plan-head',
    session: 'coach',
    path: (c) => `${team(c)}/practice/${c.practiceEventId}`,
    ready: '[data-room="practice-plan"][data-room-state="loaded"]',
    interact: editThePlan,
  },
  {
    // The CIRCUIT open while editing (practice plans on a phone, stage 2 · S1, 2026-09-24): on a
    // phone the sheet with its stations as one list of rows — the grip, the facts line, "+ Add a
    // station" — the rotation strip and the table under them; on a desk the card's columns. The
    // station entry below measures the station's own screen on TOP of this, never this.
    id: 'coach-practice-circuit',
    session: 'coach',
    path: (c) => `${team(c)}/practice/${c.practiceEventId}`,
    ready: '[data-room="practice-plan"][data-room-state="loaded"]',
    interact: openCircuit,
  },
  {
    // The same sheet with the CIRCUIT open and its first station's modal up (stage 3): the strip,
    // the columns and the turned grid behind it, the stepper's foot in front.
    id: 'coach-practice-station',
    session: 'coach',
    path: (c) => `${team(c)}/practice/${c.practiceEventId}`,
    ready: '[data-room="practice-plan"][data-room-state="loaded"]',
    interact: openCircuitStation,
  },
  {
    // The same sheet with the circuit's GROUPS ROOM up (stage 3 revision, D9–D12): the draw row's
    // chips and select, the pool column, the group name boxes, the player chips and the bins.
    id: 'coach-practice-groups',
    session: 'coach',
    path: (c) => `${team(c)}/practice/${c.practiceEventId}`,
    ready: '[data-room="practice-plan"][data-room-state="loaded"]',
    interact: openCircuitGroups,
  },
  {
    // The same sheet with the LIBRARY DOCKED beside it (stage 4, L5): the pair at 1440 — the sheet
    // at its letter width, the panel's rows with their grips — and the sheet alone at every
    // narrower width, where the toggle is absent by design.
    id: 'coach-practice-plan-docked',
    session: 'coach',
    path: (c) => `${team(c)}/practice/${c.practiceEventId}`,
    ready: '[data-room="practice-plan"][data-room-state="loaded"]',
    interact: dockLibrary,
  },
  {
    // THE RECORD'S FACE (practices re-evaluation stage 6, R1 · R2, 2026-09-18): the same page for a
    // practice whose run window shut months ago — "How it went" first and writable, the sheet
    // read-only in its own shape, the toolbar's three buttons and the quiet edit door. A mode of
    // the plan page, never measured until it was built.
    id: 'coach-practice-record',
    session: 'coach',
    path: (c) => `${team(c)}/practice/${c.recordPracticeEventId}`,
    ready: '[data-room="practice-plan"][data-record="record"]',
  },
  {
    // The record with a row OPEN to read: the block's words as text, its lines, nothing to press.
    id: 'coach-practice-record-open',
    session: 'coach',
    path: (c) => `${team(c)}/practice/${c.recordPracticeEventId}`,
    ready: '[data-room="practice-plan"][data-record="record"]',
    interact: openFirstBlock,
  },
  // The three library tabs (stage 4, L3 · L9): tables on the list recipe, cards at ≤640 — the 267px
  // phone row was this stage's own defect, so the tabs are measured at every width.
  { id: 'coach-practice-drills', session: 'coach', path: (c) => `${team(c)}/practice?section=drills`, ready: 'h1' },
  { id: 'coach-practice-templates', session: 'coach', path: (c) => `${team(c)}/practice?section=templates`, ready: 'h1' },
  { id: 'coach-practice-circuits', session: 'coach', path: (c) => `${team(c)}/practice?section=circuits`, ready: 'h1' },
  // A TEAM WITH NOTHING TO START FROM (Practice plans Stage 1, Session 1A, 2026-12-30): one unplanned practice and nothing
  // else, so these are the EMPTY faces of screens every other entry measures full. Seeded by seed-first-plan-team.mjs.
  { id: 'coach-first-plan-practices', session: 'coach', path: (c) => `${firstPlan(c)}/practice`, ready: 'h1' },
  { id: 'coach-first-plan-templates', session: 'coach', path: (c) => `${firstPlan(c)}/practice?section=templates`, ready: 'h1' },
  { id: 'coach-first-plan-circuits', session: 'coach', path: (c) => `${firstPlan(c)}/practice?section=circuits`, ready: 'h1' },
  { id: 'coach-first-plan-drills', session: 'coach', path: (c) => `${firstPlan(c)}/practice?section=drills`, ready: 'h1' },
  { id: 'coach-first-plan-blank-plan', session: 'coach', path: (c) => `${firstPlan(c)}/practice/${c.firstPlanEventId}`,
    ready: '[data-room="practice-plan"][data-room-state="loaded"]' },
  { id: 'coach-first-plan-outline-used', session: 'coach', path: (c) => `${firstPlan(c)}/practice/${c.firstPlanEventId}`,
    ready: '[data-room="practice-plan"][data-room-state="loaded"]', interact: pressUseThisOutline },
  { id: 'coach-first-plan-paste-empty', session: 'coach', path: (c) => `${firstPlan(c)}/practice/${c.firstPlanEventId}`,
    ready: '[data-room="practice-plan"][data-room-state="loaded"]', interact: openPasteList },
  { id: 'coach-first-plan-paste-filled', session: 'coach', path: (c) => `${firstPlan(c)}/practice/${c.firstPlanEventId}`,
    ready: '[data-room="practice-plan"][data-room-state="loaded"]', interact: openPasteListFilled },
  { id: 'coach-first-plan-home', session: 'coach', path: firstPlan, ready: 'h1' },
  { id: 'coach-first-plan-setup', session: 'coach', path: firstPlan, ready: 'h1', interact: openSetupList,
    scope: '[role="group"][aria-label="Season setup"]' },
  {
    ...RUN_SCREEN,
    id: 'coach-practice-run',
    // Stage 7 (2026-09-18): Run practice opens on the plan as a LIST — that is the screen this entry
    // measures; the stop and the station behind its rows are the three entries after it.
    note: 'The field screen sets its OWN, HIGHER floor (56px) and is held to it by practice-run-layout.spec.ts — the list it opens on (block rows 56, station rows 44) and the block screen alike. Re-checking the 44px floor here would be weaker, not stronger.',
  },
  // Practice plans on a phone, stage 3 (2026-09-25): the screens BEHIND the list's rows — a plain stop
  // (the headed lines) and a station, at rest and half a screen in; on a phone the full screen of its
  // own with the block stepper at its foot (stage 3b — the "-docked" id predates it). Same floor note
  // as the list: the spec holds the 56px.
  { ...RUN_SCREEN, id: 'coach-practice-run-stop', interact: (page) => openRunRow(page, 'block') },
  { ...RUN_SCREEN, id: 'coach-practice-run-station', interact: (page) => openRunRow(page, 'station') },
  { ...RUN_SCREEN, id: 'coach-practice-run-station-docked', interact: openRunStationScrolled },

  // ── Game day (P1–P3) ────────────────────────────────────────────────────────
  {
    id: 'coach-game-console',
    session: 'coach',
    path: (c) => `${team(c)}/game/${c.gameEventId}`,
    // The console has NO <h1> — it is a phone-first instrument, not a document. This sticky header
    // strip is rendered ONLY in live mode, so it proves two things at once: the screen resolved,
    // and it resolved as the console rather than the read-only recap the same URL serves outside a
    // live window. `resolveUatContext()` keeps the probe game live so that stays true.
    ready: '[data-sticky="head"]',
    note: 'The portal\'s only genuinely phone-first screen — a coach holding a phone one-handed at a fence in daylight. Tap floor and contrast matter here more than anywhere, and P1/P2/P3 all shipped before it could be rendered at all.',
  },

  // ── Money ───────────────────────────────────────────────────────────────────
  /* ⚠ Every Money tab needs its OWN screen entry, addressed as `?section=…`. The hub keeps every
     visited panel MOUNTED but `display: none` while inactive, so a hidden panel has zero geometry
     and the sweep measures nothing in it — the bare `/accounting` screen proves only the Overview.
     Addressing a section makes THAT tab the visible one, which is the only way its tables can be
     rendered and measured (2026-08-13: the standalone /accounting/<tab> routes are permanent
     redirects into these URLs now — never point a screen at one, or every Money screen silently
     measures the redirect target's default state instead). */
  { id: 'coach-accounting',        session: 'coach', path: (c) => `${team(c)}/accounting`,                              ready: 'h1' },
  { id: 'coach-budget',            session: 'coach', path: (c) => `${team(c)}/accounting?section=budget`,           ready: 'h1' },
  { id: 'coach-budget-vs-actual',  session: 'coach', path: (c) => `${team(c)}/accounting?section=budget-vs-actual`, ready: 'h1' },
  /* ⚠⚠ THE REPORT'S OTHER TWO VIEWS, AND THE BUDGET TAB'S BY-PERIOD GRID, LIVE IN DEVICE MEMORY —
     NOT THE URL. So the entry above has only ever measured the Statement, and `coach-budget`
     only the List: By activity, Months and By period had never been rendered by this sweep. The
     2026-09-06 table review seeded the stored preference and looked, and found the Months view's
     figure doors at 44 × 26px on a phone — under the floor the Statement's doors clear — with
     nothing to catch it. `storage` returns the keys the panel reads on mount (the same keys the
     product writes; see `prefsKey` in the BvA panel and `viewPrefsKey` in the Budget panel); the
     runner seeds them, reloads, measures, and removes them again. Three entries, because each is
     a different table with its own controls. */
  { id: 'coach-bva-activity', session: 'coach', path: (c) => `${team(c)}/accounting?section=budget-vs-actual`, ready: 'h1',
    storage: (c) => ({ [`flhq-coach-bva-view:${c.teamId}:${c.programYearId}`]: JSON.stringify({ view: 'activity' }) }) },
  { id: 'coach-bva-months',   session: 'coach', path: (c) => `${team(c)}/accounting?section=budget-vs-actual`, ready: 'h1',
    storage: (c) => ({ [`flhq-coach-bva-view:${c.teamId}:${c.programYearId}`]: JSON.stringify({ view: 'months' }) }) },
  { id: 'coach-budget-period', session: 'coach', path: (c) => `${team(c)}/accounting?section=budget`, ready: 'h1',
    storage: (c) => ({ [`flhq-coach-budget-view:${c.teamId}:${c.programYearId}`]: JSON.stringify({ view: 'period' }) }) },
  /* ⚠ ONE SCREEN BECAME TWO (Money split P1, 2026-08-16) — a DELIBERATE baseline edit, not drift.
     `coach-expenses` measured a screen holding four sub-tabs; Transactions and Payables are now
     separate tabs with two sub-views each, and each has to be addressed on its own or half of what
     the old entry covered goes unmeasured.

     ⚠⚠ AND TWO BECAME THREE (Payables Rebuild P3, 2026-08-20) — for the reason the settlement sheet
     and the collapsed team-settings groups already taught this file: THE SWEEP ONLY MEASURES WHAT
     IS ACTUALLY DRAWN. Payables is now ONE list with a `Group by` arrangement, and the two
     arrangements deliberately default differently:

       · `coach-payables` (no param) opens grouped by COMMITMENT and **folded** — so it measures the
         bill headers, the fold controls and the toolbar, and measures NO installment rows at all.
         On its own it is a green check over a collapsed list, which is exactly the blind spot that
         has bitten twice before.
       · `coach-payables-schedule` addresses `?tab=schedule`, the dated arrangement, which defaults
         **open** — so the installment rows, the period bands and their totals are drawn and
         measured. It is also the live URL contract the Money hub and the Scheduled drill-in send,
         so this entry proves that link lands on something real as well.

     Both are needed. Dropping either leaves half the screen unmeasured.

     ⚖⚖ AND THE TABS BECAME ONE LEDGER WITH THREE VIEWS (Payables→Ledger fold, 2026-08-28) — the
     ADDRESSES moved; the three entries stay, because each still measures a shape the others cannot:
     the Timeline (register, sticky toolbar), By bill FOLDED (headers + fold controls, no rows),
     and By due date OPEN (rows, bands, totals). ⚠ The IDS deliberately keep their pre-fold names —
     the accepted-findings baseline is keyed on them, and renaming an id silently discards its
     accepted entries (this file's own lesson). Every path states `?view=` explicitly so the
     panel's per-device view memory can never re-aim a sweep entry. */
  { id: 'coach-transactions',      session: 'coach', path: (c) => `${team(c)}/accounting?section=ledger&view=timeline`, ready: 'h1' },
  { id: 'coach-payables',          session: 'coach', path: (c) => `${team(c)}/accounting?section=ledger&view=bills`,    ready: 'h1' },
  { id: 'coach-payables-schedule', session: 'coach', path: (c) => `${team(c)}/accounting?section=ledger&view=due`,      ready: 'h1' },
  /* The fourth view, Bank (Bank balance check BC7a): the head line, the check, the saved checks. */
  { id: 'coach-ledger-bank',       session: 'coach', path: (c) => `${team(c)}/accounting?section=ledger&view=bank`,     ready: 'h1' },
  /* The team's Payees — a WINDOW over the Ledger since round 3 (Ledger Parity D8, owner 2026-10-02; the page it
     replaced was built the same day and never shipped), opened from Tools; and one payee inside it (D9), the
     record that reads first with its entries as the Ledger's own rows. The id is the page's, kept. */
  { id: 'coach-payees',            session: 'coach', path: (c) => `${team(c)}/accounting?section=ledger&view=timeline`, ready: 'h1', scope: '[role="dialog"][data-room="payees"]', interact: openPayeesWindow },
  { id: 'coach-payee',             session: 'coach', path: (c) => `${team(c)}/accounting?section=ledger&view=timeline`, ready: 'h1', scope: '[role="dialog"][data-room="payees"]', interact: (p) => openPayeesWindow(p, { firstPayee: true }) },
  /* ⚠⚠ ONE BILL — AND IT HAD NEVER BEEN SWEPT AT ALL (Payables Rebuild Part B, 2026-08-26).
     Part A shipped this screen as a sub-view of Payables and no entry was added with it, so a whole
     screen — a header, a standing figure, a fields block, an unbounded schedule and a payments list
     — went unmeasured at every width. It is a `?bill=` URL, not a modal, so nothing excused it;
     the two entries above prove the LIST, and a list is not its drill-in.

     Part B made the omission expensive rather than merely untidy: it draws six live controls (two
     of them comboboxes) and a docked save strip, all in slots that inherit NO tap floor from
     anything — which is precisely how a relocated control landed at 30px once before.

     ⚖⚖ AND IT IS A ROOM NOW (List · Room · Question Phase C, 2026-09-04), which is why `ready`
     moved rather than the ID. The id is DELIBERATELY unchanged: the accepted-findings baseline is
     keyed on it, and renaming an id silently discards every entry it holds — this file's own
     lesson, recorded on the Payables ids above. What the sweep opens is the same URL and the same
     record; what it now measures is the overlay, its four tiles, its pinned foot and the walk.

     ⚠ WHAT THIS CANNOT SEE: the sweep renders and measures, it does not TYPE. The editing states —
     a combobox open over the schedule, "Saving…", a refused rename, the History fold OPEN, a
     payment's Remove question docked in the foot — are owner-QA coverage only and are walked in the
     ledger section, not here. A green run on this entry is a claim about the room at REST.

     ⚠⚠ `ready` IS NOT `h1` HERE, unlike every other Money entry, and the reason survived the
     re-home unchanged. The hub's own `<h1>` is on screen before this record's data arrives, so
     waiting on it would unblock the sweep over "Loading payment details…" and report a green check
     for a room that had not drawn. The pair below is the shell's own: `data-room` names the room
     and `data-room-state` flips to `loaded` only once the STANDING is in hand — the same condition
     the retired `data-commitment="loaded"` carried, now spelled the way every other room spells it.
     `tests/unit/room-address-keys-guard.test.ts` fails the build if this selector and the shell's
     `sentinel="bill"` ever stop naming each other. */
  { id: 'coach-commitment',        session: 'coach', path: (c) => `${team(c)}/accounting?section=ledger&bill=${c.commitmentId}`, ready: '[data-room="bill"][data-room-state="loaded"]' },
  { id: 'coach-dues',              session: 'coach', path: (c) => `${team(c)}/accounting?section=dues`,             ready: 'h1' },
  /* ⚠⚠ THE SECOND LENS IS A SECOND SCREEN, and it was missing from this list until 2026-09-03.
     `coach-dues` above measures the Season-totals table; `?duesView=installments` draws a
     completely different body — the player × instalment grid, with its own column order, its own
     sticky pin above 1024 and its own phone cards. A sweep that measures one lens and calls the
     tab covered is the "fixture missing the failing state" trap: every check passes, on markup the
     coach never sees. The pin in particular is only provable here, because it only engages when
     the grid actually overflows. */
  { id: 'coach-dues-installments', session: 'coach', path: (c) => `${team(c)}/accounting?section=dues&duesView=installments`, ready: 'h1' },
  /* The Showing filter (owner E3, 2026-09-04) narrows both lenses; `behind` is the state a coach
     actually filters to, and the one whose empty line has to be measured. */
  { id: 'coach-dues-behind', session: 'coach', path: (c) => `${team(c)}/accounting?section=dues&duesShow=behind`, ready: 'h1' },
  /* ⚠ THE SETTLEMENT SHEET IS A DISCLOSURE, so `coach-dues` above measures it CLOSED — a pot
     card, a five-column table, two honesty strips and a payout sheet, all with zero geometry.
     That is precisely the "green sweep over an empty screen proves nothing" trap this project
     has hit twice. `?settlement=open` is the same URL a coach gets when they open it, so this
     entry sweeps the real thing rather than a fixture-only mode. */
  { id: 'coach-dues-settlement',   session: 'coach', path: (c) => `${team(c)}/accounting?section=dues&settlement=open`, ready: 'h1' },
  { id: 'coach-fundraisers',       session: 'coach', path: (c) => `${team(c)}/accounting?section=fundraisers`,      ready: 'h1' },
  /* ⚠⚠ A DRIVE'S ROOM IS ITS OWN SHAPE (List · Room · Question Phase B, 2026-09-02). The
     Fundraising tab is two flat LISTS now — `coach-fundraisers` above measures rows that never
     open — and `?fundraiser=` opens the drive's ROOM: three tiles, the entries table with its
     Edit/Remove doors, the action row and the named Prev/Next. Same lesson as the club bill's
     room and the settlement sheet: the sweep measures what is drawn, and a green list proves
     nothing about the room. `ready` waits on the room's own sentinel rather than the hub's h1,
     which is on screen before the room is. The id is unchanged so its baseline still applies —
     though rows→rooms re-keys nearly every entry, and the re-baseline carries the reason. */
  { id: 'coach-fundraiser',        session: 'coach', path: (c) => `${team(c)}/accounting?section=fundraisers&fundraiser=${c.fundraiserId}`, ready: '[data-room="drive"][data-room-state="loaded"]' },
  /* ⚠ A SPONSOR'S ROOM IS NOT THE SAME SCREEN: the system's one TWO-ZONE room — Pledged/Arrived/
     To come tiles, the Cheques zone with Edit and Undo on each arrival, and the Credited-to-players
     zone with the credit split LIVE — none of which a drive's room draws. Until 2026-08-15 nothing
     automated had opened a sponsor at all, and a green `coach-fundraiser` proved nothing about it.
     The fixture resolves the SEEDED sponsor by name (two cheques + a credit split) so this never
     sweeps a bare pledge's emptiest state. */
  { id: 'coach-sponsor',           session: 'coach', path: (c) => `${team(c)}/accounting?section=fundraisers&fundraiser=${c.sponsorId}`, ready: '[data-room="sponsor"][data-room-state="loaded"]' },
  /* The kind-filtered list — the view the Money overview's two rows now land on (2026-08-15). It
     is the same table with a different row count, so it is cheap; what it proves is that the
     filter chips, the split summary cards and the "no sponsors this season" fallback all compose
     at every width, which the unfiltered `coach-fundraisers` entry above never shows. */
  { id: 'coach-sponsors-list',     session: 'coach', path: (c) => `${team(c)}/accounting?section=fundraisers&kind=sponsor`, ready: 'h1' },
  /* ⚠ TWO SCREENS BECAME ONE (money redesign P4, 2026-08-17) — a deliberate baseline edit, the
     mirror of the one P1 made when `coach-expenses` became `coach-transactions` +
     `coach-payables`. `coach-payment-requests` and `coach-allocations` named two tabs that no
     longer exist; the merged Club tab carries both, and it is the harder measurement of the two it
     replaced: a standing band of three figures, two titled blocks with their own toolbars, a
     collapsible bill with an instalment table inside it, and a request table with a filing column.
     The old ids' saved addresses still resolve here, but the SCREEN under test is the merged one. */
  { id: 'coach-club',              session: 'coach', path: (c) => `${team(c)}/accounting?section=club`,             ready: 'h1' },
  /* ⚠⚠ A BILL'S ROOM IS ITS OWN SHAPE (List · Room · Question Phase A, 2026-09-02). The Club tab is
     a flat LIST now — `coach-club` above measures rows that never open — and a club bill opens a
     ROOM by `?clubBill=`: four tiles, the installment table with its one-tap doors, the live filing
     control and the named Prev/Next. Same lesson as the drive expansion and the settlement sheet:
     the sweep measures what is drawn, and a green list proves nothing about the room. `ready` waits
     on the room's own sentinel rather than the hub's h1, which is on screen before the room is. */
  { id: 'coach-club-bill',         session: 'coach', path: (c) => `${team(c)}/accounting?section=club&clubBill=${c.clubBillId}`, ready: '[data-room="club-bill"][data-room-state="loaded"]' },

  // ── A team BETWEEN SEASONS — its working season has finished ────────────────
  /**
   * ⚠⚠ **THE GAP THESE CLOSE HID THREE ROUNDS OF DEFECTS** (added 2026-08-16, P2). This world had no
   * completed season anywhere in it, so Season's End, the compare list and every "this season has
   * finished" state were invisible to the sweep — the guard tests said so in as many words, and
   * every defect on that rail was found by reading source or by owner QA instead.
   *
   * They point at a DIFFERENT team (`finishedTeamId`), because the state worth rendering is a team
   * with no live year at all. Season's End is where such a team lands, the Insights hub is the
   * read-only scoreboard, and the results report carries the compare list — the whole look-back
   * layer, in three screens.
   */
  { id: 'coach-season-end',        session: 'coach', path: (c) => `${finished(c)}/season-end`,      ready: 'h1' },
  /**
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * ⚠⚠ **FOUR SCREENS WERE DELETED HERE ON 2026-08-18, AND THEY WERE REPORTING GREEN WHILE
   * MEASURING THE WRONG PAGE.**
   *
   * `coach-finished-insights` (`/history`), `coach-finished-results` (`/history/results`),
   * `coach-finished-roster` (`/roster`) and `coach-finished-money` (`/accounting`) all addressed a
   * FINISHED team. Since the closed-season ruling, a team with no live season has one destination:
   * `CoachTeamSeasonGate` redirects every other in-team route to `/season-end`. So all four were
   * being served Season's End — which has an `<h1>`, so `ready` was satisfied, findings were
   * collected, and the sweep reported on four screens it never opened.
   *
   * That is the exact failure mode this file's own notes keep warning about: **a check reporting on
   * a screen it did not see.** It is worse than a gap, because the count made the coverage look
   * larger than it was.
   *
   * ⚠ Nothing is lost by deleting them. Those four surfaces are live-season-only now, and the LIVE
   * team already sweeps every one of them (`coach-history`, `coach-history-results`, `coach-roster`,
   * `coach-accounting`). What a finished season actually draws is the shelves below.
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  /**
   * ⚠⚠ **A COLLAPSED SECTION IS INVISIBLE TO THIS SWEEP** — the same trap `coach-settings-money`
   * below documents, arriving on a second page. The practices shelf (P3 C3) is closed by default
   * BY RULING, so `coach-season-end` above measures its 44px summary row and nothing inside it: a
   * green sweep there would prove only that Season's End still has an <h1>.
   *
   * `?section=` is a REAL arrival URL — `CoachCollapseSection` opens, scrolls to and flashes the
   * named section — so this sweeps the genuine open state rather than a fixture-only mode.
   */
  { id: 'coach-finished-practices', session: 'coach', path: (c) => `${finished(c)}/season-end?section=season-practices`, ready: 'h1' },
  /**
   * ⚠ **THE TWO SHELVES ADDED ON 2026-08-18 HAD NO RENDERED COVERAGE AT ALL** until these entries,
   * for exactly the reason the note above gives: they arrive SHUT, so `coach-season-end` measured
   * their 44px summary rows and nothing inside them. They are also the two shelves that carry the
   * new month layer, the competition split and the event-type marks — i.e. every pixel this change
   * actually added.
   *
   * ⚠ A month row inside them is shut too, so what these sweep is the shelf's OPEN state: the
   * answer strip, the month rows and their 44px targets. The rows nested one level further down
   * are still unmeasured, and that is a real, stated limit rather than an oversight — addressing a
   * month would need its own URL contract, which `CoachCollapseSection` provides and the month
   * rows deliberately do not.
   */
  { id: 'coach-finished-results-shelf', session: 'coach', ready: 'h1',
    path: (c) => `${finished(c)}/season-end?section=season-results` },
  { id: 'coach-finished-roster-shelf',  session: 'coach', ready: 'h1',
    path: (c) => `${finished(c)}/season-end?section=season-roster` },
  /**
   * ⚠ The BOTTOM of the whole look-back layer, and it had no rendered coverage at all until P3 C3
   * gave it a second caller and a year. It is one level DOWN from a door, which is precisely where
   * Chunk F's expensive defects all lived.
   */
  { id: 'coach-finished-plan',      session: 'coach', ready: 'h1',
    path: (c) => `${finished(c)}/history/development/practices/${c.finishedPracticeEventId}`
      + `?from=season-end&year=${c.finishedYearId}` },
  /**
   * ⚠ The closed money book, OPEN (P4). Same reason as the practices shelf above it — collapsed by
   * ruling, so the default Season's End sweep measures a 44px summary row and nothing inside. This
   * one carries a TABLE, which is the shape most likely to overflow a 361px phone, so measuring it
   * shut would miss the only thing worth measuring.
   */
  { id: 'coach-finished-money-book', session: 'coach', ready: 'h1',
    path: (c) => `${finished(c)}/season-end?section=season-statement` },

  // ── The season around it ────────────────────────────────────────────────────
  { id: 'coach-announcements', session: 'coach', path: (c) => `${team(c)}/announcements`, ready: 'h1' },
  { id: 'coach-documents',     session: 'coach', path: (c) => `${team(c)}/documents`,     ready: 'h1' },
  { id: 'coach-staff',         session: 'coach', path: (c) => `${team(c)}/staff`,         ready: 'h1' },
  // The older coach sheets (Staff on a phone, the floor, part 4).
  { id: 'coach-staff-person',  session: 'coach', path: (c) => `${team(c)}/staff`,         ready: 'h1',
    scope: '[role="dialog"][aria-modal="true"]', interact: openStaffPerson },
  { id: 'coach-dues-schedule-form', session: 'coach', path: (c) => `${team(c)}/accounting?section=dues`, ready: 'h1',
    scope: '[role="dialog"][aria-modal="true"]', interact: openDuesScheduleForm },
  { id: 'coach-tag-delete-ask', session: 'coach', path: (c) => `${team(c)}/settings?section=tags`, ready: 'h1',
    scope: '[role="alertdialog"]', interact: openTagDeleteAsk },
  { id: 'coach-portal-tour',   session: 'coach', path: firstPlan, ready: 'h1', scope: '[role="dialog"]', interact: openPortalTour },
  { id: 'coach-settings',      session: 'coach', path: (c) => `${team(c)}/settings`,      ready: 'h1' },
  /* ⚠ TEAM SETTINGS IS SIX CLOSED GROUPS, so the entry above measures the page chrome and
     nothing else — every control lives inside a shut <details> with zero geometry, and the
     sweep skips zero-size elements rather than flagging them. A green `coach-settings` would
     therefore prove only that the page still has an <h1>: the same "green sweep over an empty
     screen" trap the settlement sheet above documents, arriving here the day the page learned
     to collapse. `?section=` is the real arrival URL a coach gets from the dues page and the
     depth chart, so these sweep the genuine open state, not a fixture-only mode.
     Two entries, not six: `money` carries the new row grammar and `lineup-rules` the numeric
     inputs and the save row — between them every widget shape on the page is measured. */
  /* ⚠ No screen for the COACH's Start next season window (Club Tier Stage 14a): only a standalone head coach holds that
     door, and the 'coach' fixture coaches a CLUB team — an entry here would measure Team settings and claim the window.
     The club's copy below is the measured one; the coach's is walked (Owner QA, the season window walk). */
  { id: 'coach-settings-money',   session: 'coach', path: (c) => `${team(c)}/settings?section=money`,        ready: 'h1' },
  { id: 'coach-settings-lineups', session: 'coach', path: (c) => `${team(c)}/settings?section=lineup-rules`, ready: 'h1' },
  /* One Tag Idiom P4 (2026-09-01): the Tags shelf is a third widget shape on this page — library
     rows expanding into the manager list — and collapsed it is invisible per the rule above. */
  { id: 'coach-settings-tags',    session: 'coach', path: (c) => `${team(c)}/settings?section=tags`,         ready: 'h1' },
  { id: 'coach-tryouts',       session: 'coach', path: (c) => `${team(c)}/tryouts`,       ready: 'h1' },
  // Club Website Stage 9C: the same window from Tryouts › Set up (q8).
  { id: 'coach-tryouts-share-kit', session: 'coach', path: (c) => `${team(c)}/tryouts?stage=setup`, ready: 'h1', interact: openShareKit },
  // The three tryout forms (Staff on a phone, F-A).
  { id: 'coach-tryouts-scorecard', session: 'coach', path: (c) => `${team(c)}/tryouts?stage=setup`, ready: 'h1',
    scope: '[role="dialog"][aria-modal="true"]', interact: pressDoorTo(/(Edit|Set up) scorecard/, 'Evaluation scorecard', 'Evaluation scorecard') },
  { id: 'coach-tryouts-session', session: 'coach', path: (c) => `${team(c)}/tryouts?stage=setup`, ready: 'h1',
    scope: '[role="dialog"][aria-modal="true"]', interact: pressDoorTo('Add session', 'Add session', 'Tryout dates') },
  { id: 'coach-tryouts-walk-up', session: 'coach', path: (c) => `${team(c)}/tryouts?stage=tryout-day&view=check-in`, ready: 'h1',
    scope: '[role="dialog"][aria-modal="true"]', interact: pressDoorTo('Add player', 'Add player') },

  /**
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * ⚠⚠ **THE INSIGHTS REPORTS PORTAL — EVERY TAB IS ADDRESSED, AND THAT IS NOT OPTIONAL**
   * (reports portal P1, 2026-08-18).
   *
   * The six reports stopped being routes and became PANELS the hub keeps mounted with
   * `display:none` while inactive. A hidden panel has zero geometry, and this sweep skips
   * zero-size elements rather than flagging them — so `coach-history` alone would measure the
   * Dashboard and report green over six unmeasured screens. That is the exact "green sweep over a
   * screen it did not see" trap the four deleted finished-season entries above document, and the
   * Money hub paid for it first.
   *
   * `?section=` is a REAL arrival URL — a coach lands on it from a bookmark, a tile, the game
   * console — so these sweep the genuine open state, not a fixture-only mode.
   *
   * ⚠ `attendance` is NOT here and that is deliberate: it keeps its long-standing id up in "The
   * week" (same screen, new address, so its existing baseline still applies).
   *
   * ⚠ **STATED GAP, NOT SILENT:** the per-opponent BOOK (`history/opponents/[opponentKey]`) is
   * still its own route and has NO entry in this file — it had none before this project either.
   * It is the deepest drill-in in the portal and one level down from a door, which is precisely
   * where Chunk F's expensive defects all lived. Adding it needs a fixture opponent key the sweep
   * can address; that is a real piece of work, so it is written down here rather than left to look
   * like coverage.
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  { id: 'coach-history',             session: 'coach', path: (c) => `${team(c)}/history`,             ready: 'h1' },
  { id: 'coach-history-development', session: 'coach', path: (c) => `${team(c)}/history?section=development`, ready: 'h1' },
  /* Development lifecycle Phase 3 (mockup screen 5): the Report selector's three reports, each with
     the fixture populated — a test with attempts (the sprint), the RANGE test (the band, the filled
     marks, the dashed average), the observed SKILL (a timeline, never a line) — and the handout. */
  { id: 'coach-history-development-progress', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/history?section=development&report=progress&player=${c.receiptPlayerId}&metric=${c.measurableTypeId}` },
  { id: 'coach-history-development-progress-range', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/history?section=development&report=progress&player=${c.receiptPlayerId}&metric=${c.rangeTypeId}` },
  { id: 'coach-history-development-progress-skill', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/history?section=development&report=progress&player=${c.receiptPlayerId}&metric=${c.skillTypeId}` },
  /* Re-evaluation stage 4 (G1 · G4, 2026-09-16): Coverage on its first Show choice — the goals as
     words — and, on a phone, the sheet the Progress summary control opens (the four selectors in
     a column). The sheet is a product gesture, not an address: below 640 the runner presses the
     summary control; at wider widths the control is not on the screen and the gesture is a no-op,
     so the entry measures the desktop row there. */
  { id: 'coach-history-development-focus', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/history?section=development&metric=focus` },
  { id: 'coach-history-development-progress-sheet', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/history?section=development&report=progress&player=${c.receiptPlayerId}&metric=${c.measurableTypeId}`,
    interact: openProgressSheet },
  { id: 'coach-history-development-practices', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/history?section=development&report=practices` },
  /* Team progress (owner rulings T1–T8, 2026-09-16): the fourth report — one row per METRIC, counts
     of motion naming nobody, the row a door to Coverage; on a phone one two-line card per metric. */
  { id: 'coach-history-development-team', session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/history?section=development&report=team` },
  { id: 'coach-history-results',     session: 'coach', path: (c) => `${team(c)}/history?section=results`,     ready: 'h1' },
  /**
   * ⚠ ADDED 2026-08-16 (archive rail Phase 2) — it was the one Insights door with NO rendered
   * coverage at all, and it had just gained a read-only mode, a season chip and a season-aware
   * certificate link. Its own `/review` had to record "not covered" for a screen this project
   * changed substantially, which is the gap worth closing rather than noting again next time.
   */
  { id: 'coach-history-awards',      session: 'coach', path: (c) => `${team(c)}/history?section=awards`,      ready: 'h1' },
  /**
   * ⚠ THE TWO REPORTS THAT HAVE NEVER BEEN SWEPT AT ALL. Playing Time carries the portal's widest
   * table (six columns, one per player, with an inline bar in a cell) and the Scouting book carries
   * a search field above a list of rows each holding two badges and a record chip — between them
   * the two shapes most likely to overflow a 361px phone. They had no rendered coverage as routes
   * either; becoming tabs is simply when it became cheap to add them.
   */
  { id: 'coach-history-playing-time', session: 'coach', path: (c) => `${team(c)}/history?section=playing-time`, ready: 'h1' },
  { id: 'coach-history-scouting',     session: 'coach', path: (c) => `${team(c)}/history?section=scouting`,     ready: 'h1' },
  // The last of the six — see the block above `coach-player`. The book is keyed by the opponent's
  // NAME, so the context reads one off a played game rather than hard-coding it.
  { id: 'coach-opponent',             session: 'coach', ready: 'h1',
    path: (c) => `${team(c)}/history/opponents/${encodeURIComponent(c.opponentKey)}` },

  /**
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * THE FREE COACHES PORTAL — added 2026-10-19 (Free coach header parity B4, layout upkeep).
   *
   * A coach with NO organization and one free team reads a different shell from every entry above:
   * `/coaches/team/{id}`, its own sidebar, and its own phone bar (Overview · Tournaments · More). Until
   * this block nothing in the sweep had ever rendered it. The fixture is `scripts/seed-free-coach-fixture.mjs`
   * — every tool on and a season of rows (players, a schedule, fees, an announcement, two bell notices),
   * because an empty team sweeps only its empty states. The team is resolved by the account's own
   * membership (`resolveFreeCoachContext`).
   *
   * No `area`: these are coach-side screens (the admin-only checks skip them, and a coach-shared file's
   * `--changed` widening picks them); `freeTeamId` has its own `--changed` sentinel in the runner, so each
   * entry finds its `[basicTeamId]` folder from its `path`. Every address was probed on 2026-10-19 and lands
   * where it was sent. ⚠ NOT LISTED: `/chat` (it redirects to the Overview while chat is paused, and
   * would measure the Overview twice) and `/coaches`, the front page, which the probe saw forward this
   * one-team coach to the team at 1440 but stay put at 390 — an entry would measure a different page per width.
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  { id: 'free-coach-overview',      session: 'freeCoach', ready: 'h1', path: (c) => freeTeam(c) },
  // The free bar's More sheet, open — at phone widths only; above them the bar is not drawn and this measures the Overview.
  { id: 'free-coach-overview-more', session: 'freeCoach', ready: 'h1', path: (c) => freeTeam(c),
    interact: openFreeMoreSheet, scope: 'nav[data-free-coach-bar] [role="menu"]' },
  { id: 'free-coach-roster',        session: 'freeCoach', ready: 'h1', path: (c) => `${freeTeam(c)}/roster` },
  { id: 'free-coach-schedule',      session: 'freeCoach', ready: 'h1', path: (c) => `${freeTeam(c)}/schedule` },
  { id: 'free-coach-tournaments',   session: 'freeCoach', ready: 'h1', path: (c) => `${freeTeam(c)}/tournaments` },
  { id: 'free-coach-explore',       session: 'freeCoach', ready: 'h1', path: (c) => `${freeTeam(c)}/explore` },
  { id: 'free-coach-fees',          session: 'freeCoach', ready: 'h1', path: (c) => `${freeTeam(c)}/fees` },
  { id: 'free-coach-announcements', session: 'freeCoach', ready: 'h1', path: (c) => `${freeTeam(c)}/announcements` },
  { id: 'free-coach-notifications', session: 'freeCoach', ready: 'h1', path: () => '/coaches/notifications' },
  { id: 'free-coach-all-tournaments', session: 'freeCoach', ready: 'h1', path: () => '/coaches/tournaments' },
  { id: 'free-coach-teams',         session: 'freeCoach', ready: 'h1', path: () => '/coaches/teams' },
  { id: 'free-coach-help',          session: 'freeCoach', ready: 'h1', path: () => '/coaches/help' },

  /**
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * THE ADMIN SIDE — added 2026-09-25, Admin Design Continuity slice 0.
   *
   * ⚠ UNTIL THIS BLOCK NO ADMIN SCREEN HAD EVER BEEN RENDERED BY A CHECK — not the club, not the
   * tournament admin that paying organizers use every weekend, not the volunteer screens. Phase 1
   * of that program moves the whole admin onto the coaches portal's kit and the one Warm / Dark
   * setting, and "renders correctly in both themes" means nothing without a known start. These
   * entries are that start: every `page.tsx` under `app/[orgSlug]/admin/**`, the frame's phone
   * More menu open, and the volunteer screens — baselined in TODAY'S DARK.
   *
   * Each entry carries an `area` (the admin's own grouping, from the Phase 0 inventory). It does
   * three jobs: it selects the admin fixture (`resolveAdminContext`), it makes an admin entry END
   * where it was sent (the admin gates by redirect — see the runner's landing check), and it is
   * what the identity check (`scripts/admin-identity.mjs`) filters on with `--only=`.
   *
   * Two orgs, because the admin draws two frames: the CLUB (`uat-rep-club`, owner session unless
   * a role is the point) and a TOURNAMENT org (`uat-plus-org`'s Championship, the one tournament in
   * the dev world with games — addressed by `?tournamentId=`, the product's own deep-link door, so
   * a remembered switcher choice can never re-aim an entry).
   *
   * ⚠ NOT LISTED, deliberately: `/official` and `/official/score` are server REDIRECTS to
   * `/scorekeeper` — an entry for either measures the scorekeeper twice and reports it as coverage.
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  // ── The frame, open (the phone More menu) — slice 1 rebuilds it; a screen at rest never shows it.
  // Scoped to the open menu; above 900 the bar is not drawn and the entry measures the page.
  { id: 'admin-club-more', area: 'frame', session: 'repClubOwner', ready: 'h1',
    path: (c) => `/${c.clubSlug}/admin`, interact: openAdminMoreSheet,
    scope: 'nav[aria-label="Admin mobile navigation"] [role="menu"]' },
  { id: 'admin-tourn-more', area: 'frame', session: 'orgOwner', ready: 'h1',
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments/dashboard?tournamentId=${c.tournamentId}`, interact: openAdminMoreSheet,
    scope: 'nav[aria-label="Admin mobile navigation"] [role="menu"]' },
  // The same sheet for each newer club seat (Staff on a phone S1-D, 2026-12-25): each lists different places, and only the owner's was
  // ever opened here. Sign-ins: `authenticate: club seat …` (tests/uat/auth.setup.ts).
  ...[['league-admin', 'clubLeagueAdmin'], ['head-rep', 'clubHeadRep'], ['head-senior', 'clubHeadSenior'], ['fields', 'clubFields'], ['website', 'clubWebsite']]
    .map(([seat, session]) => ({ id: `admin-club-more-${seat}`, area: 'frame', session, ready: 'h1',
      path: (c) => `/${c.clubSlug}/admin`, interact: openAdminMoreSheet,
      scope: 'nav[aria-label="Admin mobile navigation"] [role="menu"]' })),
  // An assistant coach's sheet: no tiles (N8, owner 2026-12-25), so every page is a row. The club fixture's team, a coach-side screen.
  { id: 'coach-assistant-more', needsAdminContext: true, session: 'clubAssistant', ready: 'h1',
    path: (c) => `/${c.clubSlug}/coaches/teams/${c.clubTeamId}`, interact: openMoreSheet,
    scope: 'nav[aria-label="Coaches mobile navigation"] [role="menu"]' },

  // ── Hub + onboarding (the hub is Club Stage 1's to redesign; listed so switch-off stays proven) ──
  // ⚠ The hub waits for its BODY, not 'h1': since the Admin header bar's A3 (2026-11-07) the hub's <h1> is the pinned bar's
  // name, drawn before the hub's own chunk mounts, so 'h1' would release an empty page.
  { id: 'admin-hub',           area: 'hub', session: 'repClubOwner',  ready: '[data-club-hub]', path: (c) => `/${c.clubSlug}/admin` },
  // The same hub for the other two admin roles — the frame and the hub's doors differ by role, and
  // Club Stage 1 (D8) changes what each role is shown.
  { id: 'admin-hub-admin',     area: 'hub', session: 'repClubAdmin',  ready: '[data-club-hub]', path: (c) => `/${c.clubSlug}/admin` },
  // Club Tier 13c Session B: This morning's fifth card, "Outside the permit · 8", which wraps to a second row. It is asked
  // after the brief answers, so the screen waits a while for the card's own door — and measures the Overview as it stands
  // when the fixture lacks --club-dates-off (no card), rather than timing out.
  { id: 'admin-hub-outside-permit', area: 'hub', session: 'repClubOwner', ready: '[data-club-hub]', path: (c) => `/${c.clubSlug}/admin`,
    interact: async (page) => { await page.locator('[data-club-hub] a[href*="/admin/permits"]').first().waitFor({ state: 'visible', timeout: 15_000 }).catch(() => {}); } },
  // The wizard exists only for an org that has NOT finished onboarding — the rep club has, so it is
  // redirected to the hub; the plain Club-plan org has not (its owner is the org-owner login). It
  // opens on the house-league step by itself, reading only.
  // The CLUB org's setup page. It used to open the house-league wizard on arrival, and this waited
  // for that dialog; Club Stage 1 (A11) stopped it — a rep club was dropped into "create your first
  // season" — so the page itself is what is ready now.
  { id: 'admin-onboarding',    area: 'hub', session: 'orgOwner',      ready: 'h1', path: (c) => `/${c.onboardingOrgSlug}/admin/onboarding` },
  { id: 'admin-notifications', area: 'hub', session: 'repClubOwner',  ready: 'h1', path: (c) => `/${c.clubSlug}/admin/notifications` },

  // ── Organization ──
  // The Organization hub retired (Club Tier Stage 13i, A5): `/org` forwards to the first tab, so it has no screen of its
  // own to measure. Its slot measures the tab 13i added in Members' place for someone without Members: The board.
  { id: 'admin-org-board',             area: 'org', session: 'repClubRegistrar', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/board` },
  // ⚠ The member list has NO defined order — the members API selects without an ORDER BY, so rows
  // come back in storage order and move whenever a member row is touched (two loads of the same
  // unchanged screen, minutes apart, drew the eight rows in two orders). A product defect, handed to
  // Club Stage 1 (it redesigns Members); until it is fixed the identity check masks the list, and
  // the frame and header around it stay checked. The mask comes off with the fix.
  { id: 'admin-org-members',           area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/members`,
    identityMask: ['[class*="tableWrap"]'] },
  { id: 'admin-org-members-coaching',  area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/members`,
    interact: openCoachingFold, identityMask: ['[class*="tableWrap"]'] },
  { id: 'admin-org-members-audit',     area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/members/audit` },
  { id: 'admin-org-billing',           area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/org/billing` },
  { id: 'admin-org-settings',          area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/settings` },
  // Club seats Stage 2 (2A): Settings' rows open record windows (read, then the pencil's form); an admin's Settings.
  { id: 'admin-org-settings-details',  area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/settings`,
    interact: openSettingsRow('Club details'), scope: '[data-kit-dialog]' },
  { id: 'admin-org-settings-details-edit', area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/settings`,
    interact: openSettingsRow('Club details', { edit: true }), scope: '[data-kit-dialog]' },
  { id: 'admin-org-settings-two-step', area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/settings`,
    interact: openSettingsRow('Two-step sign-in', { edit: true }), scope: '[data-kit-dialog]' },
  { id: 'admin-org-settings-admin',    area: 'org', session: 'repClubAdmin', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/settings` },

  // ── Club Tier Stage 1's screens and windows (the club setup checklist for a club that finished setup,
  // the open kit windows, the treasurer's hub and board).
  { id: 'admin-hub-treasurer',         area: 'hub', session: 'repClubTreasurer', ready: '[data-club-hub]', path: (c) => `/${c.clubSlug}/admin` },
  // Club seats Session 4C: the website volunteer's Overview, with "… registration is open" while a season takes sign-ups (seed-club-seats-stage4).
  { id: 'admin-hub-website',           area: 'hub', session: 'clubWebsite', ready: '[data-club-hub]', path: (c) => `/${c.clubSlug}/admin` },
  { id: 'admin-club-setup',            area: 'hub', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/onboarding?plan=club` },
  { id: 'admin-org-members-treasurer', area: 'org', session: 'repClubTreasurer', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/members` },
  // Club seats Stage 4A: the page wall with Ask for access beside Back (a treasurer holds no tournament control, so every tournament
  // page is the wall, in the club's own frame). The button wraps under Back, full width, on a phone.
  { id: 'admin-tournaments-wall-treasurer', area: 'org', session: 'repClubTreasurer', ready: '[data-not-yours] [data-access-ask]', path: (c) => `/${c.clubSlug}/admin/tournaments/schedule` },
  { id: 'admin-org-members-invite',    area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/members`,
    interact: openKitInvite, scope: '[data-kit-dialog]' },
  { id: 'admin-org-members-invite-level', area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/members`,
    interact: openKitInviteLevelHead, scope: '[data-kit-dialog]' },
  { id: 'admin-org-members-manage',    area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/members`,
    interact: openKitManage, scope: '[data-kit-dialog]' },
  { id: 'admin-org-members-co-owner',  area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/members`,
    interact: openKitCoOwner, scope: '[data-kit-dialog][data-raised]' },
  { id: 'admin-org-members-step-down', area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/members`,
    interact: openKitStepDown, scope: '[data-kit-dialog][data-raised]' },
  { id: 'admin-org-settings-offline',  area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/public-site`,
    interact: openKitTakeOffline, scope: '[data-kit-dialog]' },
  { id: 'admin-org-settings-pdf',      area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/org/settings/pdf` },
  { id: 'admin-org-venues',            area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/permits/venues` },
  // Club Tier Stage 6b: the Venue library's read-first venue window and Add venue (it asks), and the club calendar's
  // (Re-pathed by Club seats Stage 1: the library is Permits & venues' Venues tab; the ids keep their baselines.)
  // three views (desk and phone — the sweep's widths). The calendar opens on the sweep clock's week.
  // Club seats 1B: the window opens from the venue's own page (its Edit, straight into the form); the page is its own screen.
  { id: 'admin-org-venues-window',     area: 'org', session: 'repClubOwner', ready: '#venue-week-head', path: (c) => `/${c.clubSlug}/admin/permits/venues/${c.clubVenueId ?? 'none-yet'}`,
    interact: (page) => openKitDialogBy(page, page.getByRole('button', { name: 'Edit', exact: true }).locator('visible=true')), scope: '[data-kit-dialog]' },
  { id: 'admin-org-venue-page',        area: 'org', session: 'repClubOwner', ready: '#venue-week-head', path: (c) => `/${c.clubSlug}/admin/permits/venues/${c.clubVenueId ?? 'none-yet'}` },
  { id: 'admin-org-venues-add',        area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/permits/venues`,
    interact: (page) => openKitDialogBy(page, page.locator('#org-venue-add-btn:visible')), scope: '[data-kit-dialog]' },
  // Club Tier Stage 10a: the permits list (the year pill, the table in its bands), a permit's read-first window (its time,
  // the cost and use bands, the rows), and Add permit (it asks). Fixture: --club-permits. Re-pathed by 13c (C1 = A): the
  // list is the Permits place now, out of the Venue library's switch (the ids keep their baselines).
  { id: 'admin-org-permits',           area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/permits` },
  { id: 'admin-org-permit-window',     area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/permits`,
    interact: (page) => openKitDialogBy(page, page.locator('table button:visible, [data-row-list] button:visible')), scope: '[data-kit-dialog]' },
  { id: 'admin-org-permit-add',        area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/permits`,
    interact: (page) => openKitDialogBy(page, page.locator('#org-permit-add-btn:visible')), scope: '[data-kit-dialog]' },
  // Club seats Stage 2C: Permits & venues › Setup (the club holds permits), its one row and the record window it opens.
  { id: 'admin-org-permits-setup',        area: 'org', session: 'repClubOwner', ready: '[data-row-list]', path: (c) => `/${c.clubSlug}/admin/permits/setup` },
  { id: 'admin-org-permits-setup-window', area: 'org', session: 'repClubOwner', ready: '[data-row-list]', path: (c) => `/${c.clubSlug}/admin/permits/setup`,
    interact: (page) => openKitDialogBy(page, page.locator('[data-row-list] button:visible')), scope: '[data-kit-dialog]' },
  { id: 'admin-calendar',              area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/calendar` },
  // Club Tier Stage 10a: a booking's read window (the permit's one line sits under Clashes with / Busy then).
  // A booking is a button wearing its owner's colour edge (an inline style) — never the toolbar's sheets; the calendar
  // opens on today's week, so it steps forward to the first week that holds one (the fixture's 6a week).
  { id: 'admin-calendar-window',       area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/calendar`,
    interact: async (page) => {
      const booking = page.locator('main button[aria-haspopup="dialog"][style]:visible');
      for (let i = 0; i < 4 && (await booking.count()) === 0; i++) {
        const next = page.locator('button[aria-label="Next week"]:visible').first();
        if (!(await next.count())) break;
        await next.click();
        await page.waitForTimeout(900);
      }
      // The card's venue name is a link lying over the middle of its button (Club seats 1C), so press the time's corner.
      if (await booking.count() === 0) return;
      await booking.first().click({ position: { x: 8, y: 8 } });
      await page.locator('[data-kit-dialog]').first().waitFor({ state: 'attached', timeout: 15_000 });
      await page.waitForTimeout(300);
    }, scope: '[data-kit-dialog]' },
  // Club Tier 13c Session B: the fixture's first date off (--club-dates-off) — its day chip "Outside the permit" with "See
  // the permit ›", and the warning beside each booking still standing (Week, then List); and three weeks past the permit's
  // end, an empty week naming the next event ("Nothing is booked this week. Next: …"). `clubDatesOffDay` is null until
  // that step has run, and the Calendar then opens on today's week.
  { id: 'admin-calendar-dates-off',    area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/calendar?day=${c.clubDatesOffDay}` },
  { id: 'admin-calendar-dates-off-list', area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/calendar?day=${c.clubDatesOffDay}`,
    interact: async (page) => { const b = page.locator('[aria-label="Show the calendar as"] button:has-text("List"):visible').first(); if (await b.count()) { await b.click(); await page.waitForTimeout(600); } } },
  { id: 'admin-calendar-empty-week',   area: 'org', session: 'repClubOwner', ready: 'h1',
    path: (c) => `/${c.clubSlug}/admin/calendar${c.clubDatesOffDay ? `?day=${addCalendarDays(c.clubDatesOffDay, 21)}` : ''}` },
  { id: 'admin-calendar-list',         area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/calendar`,
    interact: async (page) => { const b = page.locator('[aria-label="Show the calendar as"] button:has-text("List"):visible').first(); if (await b.count()) { await b.click(); await page.waitForTimeout(600); } } },
  { id: 'admin-calendar-month',        area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/calendar`,
    interact: async (page) => { const b = page.locator('[aria-label="Show the calendar as"] button:has-text("Month"):visible').first(); if (await b.count()) { await b.click(); await page.waitForTimeout(600); } } },
  // Club Tier Stage 11a part B: Schedules (the list in its bands), New schedule (step 1), a schedule's page (the grid and
  // Fair shares) and its windows — a slot, Bill the teams, Send. The fixture seeds no schedule (it only clears them on a
  // reset): the page and its windows open the club's NEWEST schedule (`clubScheduleId`, which the dome walk builds) and
  // wait for its own view switch, so a club with none is reported unmeasured, never measured on a "not found". The
  // coach's review card is head-coach only and the sweep has no club head coach's sign-in — walk 6 measures it.
  { id: 'admin-schedules',             area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/schedules` },
  // New schedule OPENS on "Copy a schedule, or start blank" once the club has a schedule (owner, 2026-10-13): this entry
  // goes on through Start blank so it keeps measuring step 1; `-opening` measures the list itself (on a club with no
  // schedule yet the window has no opening screen, and that entry measures step 1 again).
  { id: 'admin-schedule-new',          area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/schedules`,
    interact: async (page) => {
      await openKitDialogBy(page, page.locator('main button.btn-lime:visible:has-text("New schedule")'));
      const blank = page.locator('[data-kit-dialog] button.btn-lime:visible:has-text("Start blank")').first();
      if (await blank.count()) { await blank.click(); await page.waitForTimeout(400); }
    }, scope: '[data-kit-dialog]' },
  { id: 'admin-schedule-new-opening',  area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/schedules`,
    interact: (page) => openKitDialogBy(page, page.locator('main button.btn-lime:visible:has-text("New schedule")')), scope: '[data-kit-dialog]' },
  { id: 'admin-schedule',              area: 'org', session: 'repClubOwner', ready: '[aria-label="Read the schedule"], #read-schedule-title', path: (c) => `/${c.clubSlug}/admin/schedules/${c.clubScheduleId ?? 'none-yet'}` },
  { id: 'admin-schedule-slot',         area: 'org', session: 'repClubOwner', ready: '[aria-label="Read the schedule"], #read-schedule-title', path: (c) => `/${c.clubSlug}/admin/schedules/${c.clubScheduleId ?? 'none-yet'}`,
    interact: (page) => openKitDialogBy(page, page.locator('main [data-slot-chip]:visible')), scope: '[data-kit-dialog]' },
  { id: 'admin-schedule-bill',         area: 'org', session: 'repClubOwner', ready: '[aria-label="Read the schedule"], #read-schedule-title', path: (c) => `/${c.clubSlug}/admin/schedules/${c.clubScheduleId ?? 'none-yet'}`,
    // 13c Session C (C4 = A): Fair shares and the bill opens from the band's Bill tile (Fair shares left the View menu).
    interact: (page) => openKitDialogBy(page, page.locator('main [role="group"][aria-label="Fair shares"] button:visible')), scope: '[data-kit-dialog]' },
  // Bill the teams (or The bill · N payments), now one step inside Fair shares and the bill (13c Session C, C4).
  { id: 'admin-schedule-bill-window',  area: 'org', session: 'repClubOwner', ready: '[aria-label="Read the schedule"], #read-schedule-title', path: (c) => `/${c.clubSlug}/admin/schedules/${c.clubScheduleId ?? 'none-yet'}`,
    interact: async (page) => {
      await openKitDialogBy(page, page.locator('main [role="group"][aria-label="Fair shares"] button:visible'));
      await openKitDialogBy(page, page.locator('[data-kit-dialog] button:visible:has-text("Bill the teams"), [data-kit-dialog] button:visible:has-text("The bill ·")'));
    }, scope: '[data-kit-dialog]' },
  // 13c Session C (C2, C4): the schedule built from the 13c fixture permit (`--club-dates-off`) — the top line's permit door
  // and Needs attention's "Outside the permit" row with "Take … off". Null until that step has run (reported unmeasured).
  { id: 'admin-schedule-dates-off',    area: 'org', session: 'repClubOwner', ready: '[data-outside-permit]', path: (c) => `/${c.clubSlug}/admin/schedules/${c.clubDatesOffScheduleId ?? 'none-yet'}` },
  { id: 'admin-schedule-send',         area: 'org', session: 'repClubOwner', ready: '[aria-label="Read the schedule"], #read-schedule-title', path: (c) => `/${c.clubSlug}/admin/schedules/${c.clubScheduleId ?? 'none-yet'}`,
    interact: (page) => openKitDialogBy(page, page.locator('main button.btn-lime:visible:has-text("Send")')), scope: '[data-kit-dialog]' },
  { id: 'admin-org-coach-links',       area: 'org', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/bring-in` },
  { id: 'admin-tournaments-list',      area: 'org', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/tournaments/manage` },

  // ── Rep Teams (15U AAA: a live 2026 season and a finished 2025 one) ──
  // The hub's Upcoming Bills panel counts days to each due date on the SERVER's real clock, which the
  // identity check's pinned page clock cannot reach — found by the slice 3 capture (2026-09-27): a
  // "before" at 01:22 UTC and an "after" past local midnight read "56d overdue" then "57d", styling
  // identical. The rows, lane counts and overdue pill are masked; the panel's frame stays checked.
  // The board's Upcoming bills panel (and its identity masks) left with Club Tier Stage 3a: a team's
  // bills are read on Accounting › Allocations › Coming due now.
  // ⚠ Rep teams' and a season's tab pages wait for the place's BODY, not 'h1': since the Admin header bar's Phase 2 (2026-11-07)
  // their <h1> is the pinned bar's name, drawn from the address before the place's frame mounts. A team
  // (its own place, still on the paper) keeps its own heading, so 'h1' still serves it.
  { id: 'admin-rep-teams',             area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams` },
  { id: 'admin-rep-assistant-coaches', area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/assistant-coaches` },
  { id: 'admin-rep-documents',         area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/documents` },
  { id: 'admin-rep-past',              area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/past` },
  { id: 'admin-rep-shared-library',    area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/shared-library` },
  // Club Tier Stage 2 · session 3: the TEAM is the unit — its page, its Coaches · Tryouts · Roster ·
  // Schedule, and the season windows. The old season ("program year") pages are one redirect now,
  // so they are no longer screens of their own.
  { id: 'admin-rep-team',              area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}` },
  { id: 'admin-rep-team-start-season', area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}`,
    interact: (page) => openKitDialogBy(page, page.locator('button[aria-label="Start next season"]:visible')), scope: '[data-kit-dialog]' },
  // Club Tier Stage 14a: the same window with "the same players" picked — the division box and the inline tick list.
  { id: 'admin-rep-team-start-season-players', area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}`,
    interact: (page) => openSeasonWindowMovingUp(page, page.locator('button[aria-label="Start next season"]:visible')), scope: '[data-kit-dialog]' },
  // Club Website Stage 8 follow-ups · Session 5: the Rename window (drawing tab 4) — a name, the running season's two choices, what
  // closed seasons keep, and the spelling box.
  { id: 'admin-rep-team-rename',       area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}`,
    interact: (page) => openKitDialogBy(page, page.getByRole('button', { name: 'Rename', exact: true })), scope: '[data-kit-dialog]' },
  { id: 'admin-rep-team-closed',       area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubClosedTeamId}` },
  { id: 'admin-rep-team-coaches',      area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/coaches` },
  { id: 'admin-rep-team-coach-invite', area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/coaches`,
    interact: (page) => openKitDialogBy(page, page.locator('button[aria-label="Invite a coach"]:visible')), scope: '[data-kit-dialog]' },
  { id: 'admin-rep-team-tryouts',      area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/tryouts` },
  // Club Website Stage 9C: the "Poster and picture" window from the Sign-ups box.
  { id: 'admin-rep-team-tryouts-share-kit', area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/tryouts`, interact: openShareKit },
  { id: 'admin-rep-team-tryouts-closed', area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubClosedTeamId}/tryouts` },
  { id: 'admin-rep-team-roster',       area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/roster` },
  { id: 'admin-rep-team-schedule',     area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/schedule` },
  // Club Tier 6c (Ask 14): a team's schedule draws the COACH'S views read-only — its Week and its Month (the touch Month
  // at 768 and narrower) are the coach's, measured here in the admin shell; at phone widths the View drawer picks them.
  { id: 'admin-rep-team-schedule-week', area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/schedule`, interact: (p) => pickScheduleView(p, 'Week') },
  { id: 'admin-rep-team-schedule-month', area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/schedule`, interact: (p) => pickScheduleView(p, 'Month') },
  { id: 'admin-rep-documents-upload',  area: 'rep-teams', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/rep-teams/documents`,
    interact: (page) => openKitDialogBy(page, page.locator('button[aria-label="Upload template"]:visible')), scope: '[data-kit-dialog]' },
  { id: 'admin-rep-team-history',      area: 'rep-teams', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/history` },
  { id: 'admin-rep-team-history-year', area: 'rep-teams', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/history/${c.clubPastYearId}` },
  // Session 5: "Team name that season" with Change, and its small window.
  { id: 'admin-rep-team-history-year-name', area: 'rep-teams', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/rep-teams/teams/${c.clubTeamId}/history/${c.clubPastYearId}`,
    interact: (page) => openKitDialogBy(page, page.getByRole('button', { name: 'Change', exact: true })), scope: '[data-kit-dialog]' },

  // ── Accounting (the heaviest hand-set colour debt — slice 3) ──
  { id: 'admin-accounting',            area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting` },
  // The treasurer's own view — the role this area is for, and a frame the owner's does not draw.
  { id: 'admin-accounting-treasurer',  area: 'accounting', session: 'repClubTreasurer', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting` },
  // Club seats Stage 4: the list behind the "Owed to the club" tile, one level down, for both people who open the tile.
  { id: 'admin-accounting-owed',       area: 'accounting', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/accounting/owed` },
  { id: 'admin-accounting-owed-treasurer', area: 'accounting', session: 'repClubTreasurer', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/accounting/owed` },
  { id: 'admin-accounting-budget',     area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/budget` },
  { id: 'admin-accounting-bva',        area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/budget-vs-actual` },
  { id: 'admin-accounting-allocate',   area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/budget?line=${c.clubBudgetLineId}` },
  // Club Tier Stage 3a: Accounting is one page with tabs. The Ledger tab IS the book (the Book pill
  // switches it); Allocations and Payment requests moved here from Rep Teams (the old addresses
  // forward, so they are no longer screens of their own). Club Accounting · Teams (2026-10-16): Teams is the second tab, and
  // a team's account is a VIEW of it (the tab row stays; a Team pill switches team).
  { id: 'admin-accounting-ledger',     area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/ledger?book=${c.clubLedgerId}` },
  // Stage 3d: Payees is a WINDOW over the Ledger (its page retired) — the list (`?payees=1`, the retired page's own
  // forward) and a shared payee one level in (`?payee=`, which the retired report page forwards to). Each measures the
  // window, which is what changed; the Ledger under it is `admin-accounting-ledger`'s.
  { id: 'admin-accounting-payees',     area: 'accounting', session: 'repClubOwner', ready: '[data-kit-dialog] table, [data-kit-dialog] [data-row-list]',
    path: (c) => `/${c.clubSlug}/admin/accounting/ledger?payees=1`, scope: '[data-kit-dialog]' },
  { id: 'admin-accounting-payee-report', area: 'accounting', session: 'repClubOwner', ready: '[data-kit-dialog][data-record]',
    path: (c) => `/${c.clubSlug}/admin/accounting/ledger?payee=${c.clubSharedPayeeId}`, scope: '[data-kit-dialog]' },
  // Bank reconciliation R2c: the Bank tab, right after the Ledger (B8), as the treasurer — the role it is for. What it
  // draws is the club's state: the setup card (C1) on a club that never set up, else the open statement or the list.
  { id: 'admin-accounting-bank',       area: 'accounting', session: 'repClubTreasurer', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/bank` },
  { id: 'admin-accounting-allocations', area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/allocations` },
  { id: 'admin-accounting-coming-due', area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/allocations?view=coming-due` },
  // Stage 3d: an allocation is a WINDOW over Allocations (its page retired; `?allocation=` is its address) — the
  // allocation, then a team's bill one level in (the first team's, through the window's own row).
  { id: 'admin-accounting-allocation', area: 'accounting', session: 'repClubOwner', ready: '[data-kit-dialog] [role="group"]',
    path: (c) => `/${c.clubSlug}/admin/accounting/allocations?allocation=${c.clubAllocationId}`, scope: '[data-kit-dialog]' },
  { id: 'admin-accounting-allocation-bill', area: 'accounting', session: 'repClubOwner', ready: '[data-kit-dialog] [role="group"]',
    path: (c) => `/${c.clubSlug}/admin/accounting/allocations?allocation=${c.clubAllocationId}`, scope: '[data-kit-dialog]',
    interact: async (page) => {
      const team = page.locator('[data-kit-dialog] tbody button:visible, [data-kit-dialog] [data-row-list] button:visible').first();
      if (await team.count() === 0) return;
      await team.click();
      await page.locator('[data-kit-dialog][data-record]').first().waitFor({ state: 'attached', timeout: 15_000 });
      await page.waitForTimeout(300);
    },
    note: 'A team\'s bill opens IN PLACE inside the allocation\'s window (Ask 4) — no address of its own to land on without a split id, so the window\'s first team row opens it.' },
  { id: 'admin-accounting-allocation-new', area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/allocations?new=1` },
  { id: 'admin-accounting-payment-requests', area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/payment-requests` },
  // Online payments Stage 4 Session B: the tab (route id `payouts`, kept) opens on Payments; Payouts is its second view.
  // It opens only for a club with a payments account (uat-rep-club has one on dev).
  { id: 'admin-accounting-online-payments', area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/payouts` },
  { id: 'admin-accounting-payouts-view',    area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/payouts?view=payouts` },
  // Club seats Stage 2 Session 2B: Accounting › Setup, the club's money settings as rows; `?open=` opens a row's record window.
  { id: 'admin-accounting-setup',            area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/setup` },
  { id: 'admin-accounting-setup-treasurer',  area: 'accounting', session: 'repClubTreasurer', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/setup` },
  { id: 'admin-accounting-setup-fiscal',     area: 'accounting', session: 'repClubOwner', ready: '[data-kit-dialog]', scope: '[data-kit-dialog]', path: (c) => `/${c.clubSlug}/admin/accounting/setup?open=fiscal-year` },
  { id: 'admin-accounting-setup-refund',     area: 'accounting', session: 'repClubOwner', ready: '[data-kit-dialog]', scope: '[data-kit-dialog]', path: (c) => `/${c.clubSlug}/admin/accounting/setup?open=refund` },
  { id: 'admin-accounting-setup-gst',        area: 'accounting', session: 'repClubOwner', ready: '[data-kit-dialog]', scope: '[data-kit-dialog]', path: (c) => `/${c.clubSlug}/admin/accounting/setup?open=gst-hst` },
  { id: 'admin-accounting-setup-online',     area: 'accounting', session: 'repClubOwner', ready: '[data-kit-dialog]', scope: '[data-kit-dialog]', path: (c) => `/${c.clubSlug}/admin/accounting/setup?open=online-payments` },
  { id: 'admin-accounting-teams',      area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/teams` },
  { id: 'admin-accounting-team',       area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/teams/${c.clubTeamId}` },
  // The Team pill open over a team's account: its grouped list must stay inside the screen and scroll inside itself.
  { id: 'admin-accounting-team-pill',  area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/teams/${c.clubTeamId}`,
    interact: (page) => openPickOnePill(page, page.locator('details:has([data-pill="summary"]) > summary:visible').first(), 'Team'),
    // Scoped to the LIST wherever it is (layout upkeep A1): the panel at a desk, the sheet on a phone. Unscoped, a phone
    // measured the page rows under the sheet's dim as "hidden behind chrome" (15 a width) — the closed entry above
    // measures that page.
    scope: pickList('Team'),
    // An open pick list hangs over the page by design — its panel is placed past its pill (`content-overflow` reads that
    // as a spill). What an open list must not do, run off the screen's edge, is still measured.
    skip: ['content-overflow'],
    note: 'The Team pill (Club Accounting · Teams, Ask 2) opened: "All teams", then the teams under their group headings.' },
  { id: 'admin-accounting-team-closed', area: 'accounting', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/accounting/teams/${c.clubClosedTeamId}` },

  // ── Families (the Okafor household: a child on two teams) — one page with two tabs since Club Tier Stage 5b; a family is a
  //    record window OVER the Families tab (its address lands on the list, which opens it), so that entry measures the window.
  { id: 'admin-families',              area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/families` },
  { id: 'admin-families-show',         area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/families?show=all`,
    // The Show pill open (Club Tier Stage 5b, P1): the six questions with their counts — scoped to the list wherever it
    // is, as admin-accounting-team-pill. The closed Families entry measures the page.
    interact: (page) => openPickOnePill(page, page.locator('details summary[data-pill="summary"]').first(), 'Show'),
    scope: pickList('Show') },
  { id: 'admin-family',                area: 'families', session: 'repClubOwner', ready: '[data-kit-dialog][data-record]', scope: '[data-kit-dialog][data-record]',
    path: (c) => `/${c.clubSlug}/admin/families/${c.clubPersonId}?show=all` },
  // Club Tier Stage 14 S5: a child's page, opened from that family (its own header, no tab row).
  { id: 'admin-family-child',          area: 'families', session: 'repClubOwner', ready: 'h1',
    path: (c) => `/${c.clubSlug}/admin/families/children/${c.clubChildId}?from=${c.clubPersonId}` },
  { id: 'admin-families-duplicates',   area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/families/duplicates` },
  // Club Tier Stage 14 S6: the Children half of that tab (the Parents · Children switch turned over), and Split records open on a child's page.
  // ⚠ Both need `scripts/seed-club-children.mjs` to have run on the club (the seed runs it): a child with two seasons, and one
  // possible-duplicate pair. Without them the first measures the empty state and the second has no Split button to press.
  { id: 'admin-families-duplicates-children', area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/families/duplicates`,
    interact: async (page) => {
      const half = page.getByRole('button', { name: /^Children · \d+$/ }).first();
      if (await half.count() === 0) return;
      await half.click();
      await page.waitForTimeout(800);
    } },
  { id: 'admin-family-child-split',    area: 'families', session: 'repClubOwner', ready: 'h1',
    path: (c) => `/${c.clubSlug}/admin/families/children/${c.clubChildId}?from=${c.clubPersonId}`,
    interact: (page) => openKitDialogBy(page, page.getByRole('button', { name: 'Split records', exact: true })), scope: '[data-kit-dialog]' },
  // Board Ready Stage 6, Part 1: the Sponsorships place — its four tabs and the sponsorship form one level under Setup.
  { id: 'admin-sponsorships-deals',    area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/sponsorships` },
  { id: 'admin-sponsorships-packages', area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/sponsorships/packages` },
  { id: 'admin-sponsorships-sponsors', area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/sponsorships/sponsors` },
  // The sponsor window from that tab, measured alone: its places (the club and a tournament, each with its last day on the
  // quiet line), its deal and its logo (Public tournament pages Part 4 shipped it without a layout run).
  { id: 'admin-sponsorships-sponsor-window', area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/sponsorships/sponsors`,
    interact: openSponsorWindow, scope: '[data-kit-dialog]' },
  { id: 'admin-sponsorships-setup',    area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/sponsorships/setup` },
  { id: 'admin-sponsorships-form',     area: 'families', session: 'repClubOwner', ready: '#form-fixed', path: (c) => `/${c.clubSlug}/admin/sponsorships/setup/form` },
  // Board Ready Stage 3: the People place — its three list tabs (a person's own page needs a fixture id; walked by hand).
  // ⚠ People is HELD off production until Session 4 (lib/club-people-access.ts): sweep these on the dev server with --changed.
  { id: 'admin-people',                area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/people` },
  { id: 'admin-people-documents',      area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/people/documents` },
  { id: 'admin-people-document-types', area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/people/document-types` },
  // Club seats Stage 2C: People › Setup, its one row and the record window it opens.
  { id: 'admin-people-setup',          area: 'families', session: 'repClubOwner', ready: '[data-row-list]', path: (c) => `/${c.clubSlug}/admin/people/setup` },
  { id: 'admin-people-setup-window',   area: 'families', session: 'repClubOwner', ready: '[data-row-list]', path: (c) => `/${c.clubSlug}/admin/people/setup`,
    interact: (page) => openKitDialogBy(page, page.locator('[data-row-list] button:visible')), scope: '[data-kit-dialog]' },
  // Board Ready Stage 5, Part 1: the Events place — its list and the Add an event window. ⚠ HELD until Part 3
  // (lib/events-open.ts): it opens only on `next dev` against the dev database, so on staging or any production build these two
  // redirect to the admin home. Sweep them with `check:layout --changed` on the dev server until the hold lifts.
  { id: 'admin-events',                area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/events` },
  { id: 'admin-events-add',            area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/events`,
    interact: (page) => openKitDialogBy(page, page.getByRole('button', { name: 'Add an event', exact: true }).first()), scope: '[data-kit-dialog]' },
  // Board Ready Stage 7 Session 2: Add an event with Camp picked (Sessions, Who it's for, Overnight, GST/HST in place of Day and
  // Time), and its Add a session window raised over it. Nothing is saved. ⚠ Camps are HELD (lib/camps-open.ts): only `next dev`
  // on the dev database offers Camp; elsewhere the Kind list has no Camp, so the first screen measures the plain window and the
  // second finds no session window to open (`openCampSession` returns without one, as `openKitDialogBy` does for a missing door).
  { id: 'admin-events-add-camp',       area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/events`,
    interact: openCampWindow, scope: '[data-kit-dialog]' },
  { id: 'admin-events-add-session',    area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/events`,
    interact: openCampSession, scope: '[data-kit-dialog][data-raised]' },
  // Board Ready Stage 5, Part 3 Session 4: the event's own page with Who's coming (a record page one level down), and the three
  // public screens of an Everyone event that takes sign-ups. All four open the club's soonest such event (`resolveClubEvent` in
  // scripts/uat-fixture-context.mjs, read-only; `clubEventId` / `clubEventSlug` / `clubEventSignupToken` are null until the club
  // fixture seeds one, and `none-yet` then reaches a not-found page). The public three carry no `area` (a family is signed out;
  // `area` entries are the admin's, with its landing check and identity run), so each asks the runner for the club context with
  // `needsAdminContext`, and each names its `route` folder for `--changed` (a literal segment cannot be turned back into one).
  // `onlyWhereServed` on the event page and the form: until the date in lib/events-open.ts a production build answers "not
  // found" for both by design. ⚠ A club with no seeded event answers the same, so on a dev server a "NOT SWEPT" line here means
  // run `node scripts/seed-club-fixture.mjs --club-events`. Each `ready` mark is something only the real screen has (the
  // "not found", "this event isn't here" and "this link no longer works" screens all have an h1).
  // Board Ready Stage 7 Session 3: Events › Sign-ups (a tab once the club has a camp or clinic) and a camp's own page with its
  // Sign-ups half (in place of Who's coming). ⚠ Camps are HELD (lib/camps-open.ts): only `next dev` on the dev database serves
  // them; a production build answers "not found" for both by design. `clubCampId` is null when the club has no camp.
  { id: 'admin-events-sign-ups',       area: 'families', session: 'repClubOwner', ready: '[data-place-frame]', route: 'app/[orgSlug]/admin/events/sign-ups',
    path: (c) => `/${c.clubSlug}/admin/events/sign-ups`,
    onlyWhereServed: 'Camps are held on every production build (lib/camps-open.ts); there Sign-ups is "not found" by design' },
  { id: 'admin-event-camp-signups',    area: 'families', session: 'repClubOwner', ready: 'text=Spots taken', route: 'app/[orgSlug]/admin/events/[eventId]',
    path: (c) => `/${c.clubSlug}/admin/events/${c.clubCampId ?? 'none-yet'}`,
    // The camp's own page answers 200 either way, so Sign-ups (a real 404 while camps are held) is asked for both.
    servedAt: (c) => `/${c.clubSlug}/admin/events/sign-ups`,
    onlyWhereServed: 'Camps are held on every production build (lib/camps-open.ts); there a camp has no Sign-ups by design' },
  // Board Ready Stage 7 Session 5: the camp page's Instructors and helpers part with its Add window open over it (nothing saved).
  { id: 'admin-event-camp-staff-add',  area: 'families', session: 'repClubOwner', ready: 'text=Spots taken', route: 'app/[orgSlug]/admin/events/[eventId]',
    path: (c) => `/${c.clubSlug}/admin/events/${c.clubCampId ?? 'none-yet'}`,
    interact: (page) => openKitDialogBy(page, page.getByRole('button', { name: 'Add an instructor or helper', exact: true }).first()), scope: '[data-kit-dialog]',
    servedAt: (c) => `/${c.clubSlug}/admin/events/sign-ups`,
    onlyWhereServed: 'Camps are held on every production build (lib/camps-open.ts); there a camp has no instructors by design' },
  { id: 'admin-event-whos-coming',     area: 'families', session: 'repClubOwner', ready: 'text=Who’s coming', route: 'app/[orgSlug]/admin/events/[eventId]',
    path: (c) => `/${c.clubSlug}/admin/events/${c.clubEventId ?? 'none-yet'}` },
  { id: 'club-event',                  session: 'anon', needsAdminContext: true, ready: 'a[href*="/sign-up"]', widths: ['320'], route: 'app/[orgSlug]/events/[eventSlug]/page',
    path: (c) => `/${c.clubSlug}/events/${c.clubEventSlug ?? 'none-yet'}`,
    onlyWhereServed: 'Events is held on every production build (lib/events-open.ts); there the event page is "not found" by design' },
  { id: 'club-event-sign-up',          session: 'anon', needsAdminContext: true, ready: 'form button[type="submit"]', widths: ['320'], route: 'app/[orgSlug]/events/[eventSlug]/sign-up',
    path: (c) => `/${c.clubSlug}/events/${c.clubEventSlug ?? 'none-yet'}/sign-up`,
    onlyWhereServed: 'Events is held on every production build (lib/events-open.ts); there the sign-up form is "not found" by design' },
  { id: 'club-event-your-sign-up',     session: 'anon', needsAdminContext: true, ready: 'button:has-text("come anymore")', widths: ['320'], route: 'app/[orgSlug]/events/[eventSlug]/your-sign-up',
    path: (c) => `/${c.clubSlug}/events/${c.clubEventSlug ?? 'none-yet'}/your-sign-up/${c.clubEventSignupToken ?? 'no-link-yet'}` },
  // Club Communications: the place that replaced the Families Emails tab (/admin/club-emails), and its New email menu's
  // "To families" window open over it — the window's one door (Send is never pressed).
  { id: 'admin-club-emails',           area: 'families', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/club-emails` },
  { id: 'admin-club-email-families-window', area: 'families', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/club-emails`,
    interact: async (page) => {
      // The menu is worded "New email" at a desk and a phone drawer (still role="menu") on a phone; "To families" is its item.
      await page.locator('button[aria-haspopup="menu"]:visible', { hasText: 'New email' }).first().click();
      await page.locator('[role="menu"] [role="menuitem"]:visible', { hasText: 'To families' }).first().click();
      await page.locator('[data-kit-dialog]').first().waitFor({ state: 'attached', timeout: 15_000 });
      await page.waitForTimeout(300);
    }, scope: '[data-kit-dialog]' },

  // ── Public site builder: five rows that open in place, the club's home beside them at a desk. Only the open row is
  // measured, so each row has its own entry (a collapsed row is invisible to this sweep). The preview is an iframe; its own
  // document is the public home, swept as that. ──
  { id: 'admin-public-site',           area: 'public-site', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/public-site` },
  { id: 'admin-public-site-look',      area: 'public-site', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/public-site`, interact: openBuilderRow('look') },
  { id: 'admin-public-site-look-ask',  area: 'public-site', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/public-site`, interact: openTournamentLookQuestion },
  { id: 'admin-public-site-lists',     area: 'public-site', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/public-site`, interact: openBuilderRow('lists') },
  { id: 'admin-public-site-visibility', area: 'public-site', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/public-site`, interact: openBuilderRow('visibility') },
  // Club Website Stage 8A: Public site › Trophy case, the club's list, and its Add window opened (opening writes nothing).
  { id: 'admin-trophy-case',          area: 'public-site', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/public-site/trophy-case` },
  { id: 'admin-trophy-case-add',      area: 'public-site', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/public-site/trophy-case`,
    interact: (page) => openKitDialogBy(page, page.getByRole('button', { name: 'Add to the trophy case', exact: true })) },
  // Club Website Stage 9D: a trophy's window opened, its "Picture for Instagram" block above Remove (opening writes nothing;
  // the 2026 "Spring Classic (walk)" row on the dev fixture).
  { id: 'admin-trophy-case-edit',     area: 'public-site', session: 'repClubOwner', ready: 'h1', scope: '[data-kit-dialog]', path: (c) => `/${c.clubSlug}/admin/public-site/trophy-case`,
    interact: (page) => openKitDialogBy(page, page.locator('button[aria-haspopup="dialog"]', { hasText: 'Spring Classic (walk)' })) },
  // Club Website Stage 9D: News › Post this win, its "Picture for Instagram" block last (opening writes nothing). The dev
  // fixture's win (15U AAA, Dec 13 2026) leaves Ready after 14 days. Both measure the window alone (`scope`).
  { id: 'admin-news-win',             area: 'public-site', session: 'repClubOwner', ready: 'h1', scope: '[data-kit-dialog]', path: (c) => `/${c.clubSlug}/admin/public-site/news`,
    interact: (page) => openKitDialogBy(page, page.locator('button[aria-haspopup="dialog"]', { hasText: ' beat ' })) },
  // Club Website Stage 8B: Import past years, its paste step (a desk-only door; opening writes nothing).
  { id: 'admin-trophy-case-import',   area: 'public-site', session: 'repClubOwner', ready: 'h1', widths: ['1440'], path: (c) => `/${c.clubSlug}/admin/public-site/trophy-case`,
    interact: (page) => openKitDialogBy(page, page.getByRole('button', { name: 'Import past years', exact: true })) },
  // Public tournament pages Stage 1a Part 3 — a tournament's Branding page under the public pages' new frame (on in dev),
  // its Look card opened by the `?section=look` deep link: a club's tournament (the club's look, the shared swatches, the
  // band's phone window) and a Tournament Plus one (the plain look and the type tiles).
  { id: 'admin-t-branding-look-club', area: 'public-site', session: 'repClubOwner', ready: '#section-look', path: (c) => `/${c.clubSlug}/admin/tournaments/branding?section=look` },
  { id: 'admin-t-branding-look',      area: 'tournaments', session: 'orgOwner', ready: '#section-look', path: (c) => `/${c.tournOrgSlug}/admin/tournaments/branding?section=look&tournamentId=${c.tournamentId}` },
  // A tournament-only organization's Sponsors page (Public tournament pages Part 3): the Sponsors tab's list, tournaments only.
  { id: 'admin-t-sponsors',           area: 'tournaments', session: 'orgOwner', ready: 'input[type="search"]', path: (c) => `/${c.tournOrgSlug}/admin/tournaments/sponsors` },
  // Its sponsor window, the same window with tournaments only, measured alone.
  { id: 'admin-t-sponsor-window',     area: 'tournaments', session: 'orgOwner', ready: 'input[type="search"]', path: (c) => `/${c.tournOrgSlug}/admin/tournaments/sponsors`,
    interact: openSponsorWindow, scope: '[data-kit-dialog]' },

  // ── House league (the 2026 Fall season, registration open) ──
  { id: 'admin-house-league',          area: 'house-league', session: 'repClubOwner', ready: 'h1', path: (c) => `/${c.clubSlug}/admin/house-league` },
  { id: 'admin-hl-season',             area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}` },
  // Club Website Stage 9C: the "Poster and picture" window from the season's header.
  { id: 'admin-hl-season-share-kit',   area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}`, interact: openShareKit },
  { id: 'admin-hl-ledger',             area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/money` },
  { id: 'admin-hl-notifications',      area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/notifications` },
  { id: 'admin-hl-registrations',      area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/registrations` },
  { id: 'admin-hl-registrations-registrar', area: 'house-league', session: 'repClubRegistrar', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/registrations` },
  { id: 'admin-hl-schedule',           area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/schedule` },
  // Club Tier 13c Session B — Schedule health with a line per game on a pulled date ("the club's permit no longer holds
  // Kinsmen Park that day", "Give it a new date"). Fixture: --club-dates-off.
  { id: 'admin-hl-schedule-health',    area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', scope: '[role="dialog"]',
    path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/schedule`,
    interact: async (page) => {
      const door = page.locator('button[aria-label^="Schedule health"]:visible').first();
      // Waited for, never skipped: a door not drawn yet at the ready mark left the page behind to be measured as the window.
      await door.waitFor({ state: 'visible', timeout: 15_000 });
      await door.click();
      await page.locator('[role="dialog"]').first().waitFor({ state: 'attached', timeout: 15_000 });
      await page.waitForTimeout(300);
    } },
  // Club Tier Stage 6a — the Add Game window: the Venue field on house league's old look, and where its line sits.
  { id: 'admin-hl-schedule-add-game', area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', scope: '[role="dialog"][aria-modal="true"]',
    path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/schedule`, interact: openLeagueAddGame },
  // Scheduling end to end Stage 5 — a game's form with its division's open times (the list, or its empty line).
  { id: 'admin-hl-schedule-game-times', area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', scope: '[role="dialog"][aria-modal="true"]',
    path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/schedule`, interact: openLeagueGameTimes },
  // Scheduling end to end Stage 3 — Generate games (Tools), its first step in the medium window. Offered only while a
  // division has two teams and no games; when the fixture's divisions all have games the entry measures nothing new.
  { id: 'admin-hl-schedule-generate', area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', scope: '[role="dialog"][aria-modal="true"]',
    path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/schedule`, interact: openLeagueGenerate },
  // Scheduling end to end Stage 4 — Practice time (Tools) with each team's practices under the result: the table in the
  // medium window, its pinned headings, and the phone's rows.
  { id: 'admin-hl-practice-time', area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', scope: '[role="dialog"][aria-modal="true"]',
    path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/schedule`, interact: openLeaguePracticeTime },
  // Scheduling end to end Stage 6 — House league's time, and its "Add your own time" form (the owner's door from the
  // Overview opens it on the form).
  { id: 'admin-hl-time', area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', scope: '[role="dialog"][aria-modal="true"]',
    path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/schedule?time=1`, interact: waitForLeagueTime },
  { id: 'admin-hl-time-own', area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', scope: '[role="dialog"][aria-modal="true"]',
    path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/schedule?time=1&add=1`, interact: waitForLeagueTime },
  { id: 'admin-hl-standings',         area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/standings` },
  { id: 'admin-hl-teams',              area: 'house-league', session: 'repClubOwner', ready: '[data-place-frame]', path: (c) => `/${c.clubSlug}/admin/house-league/seasons/${c.clubSeasonId}/teams` },

  // ── Tournaments — the tournament-only frame (uat-plus-org), the Championship pinned by address ──
  ...[
['/dashboard', 'admin-t-dashboard'],
    ['/branding', 'admin-t-branding'], ['/check-in', 'admin-t-check-in'],
    ['/communication', 'admin-t-communication'],
    ['/divisions', 'admin-t-divisions'], ['/manage', 'admin-t-manage'],
    ['/registrations', 'admin-t-registrations'], ['/results', 'admin-t-results'], ['/rules', 'admin-t-rules'],
    ['/schedule', 'admin-t-schedule'], ['/settings/event', 'admin-t-settings-event'],
    // ⚰ '/settings' (the Settings & access card page) retired 2026-11-10 (navigation Phase 2 Part B, E3): it is the door to its
    // first tab now; Web address is the tab that took its fourth card (P1).
    ['/settings/web-address', 'admin-t-settings-web-address'],
    ['/settings/members/audit', 'admin-t-settings-audit'],
    ['/settings/notifications', 'admin-t-settings-notifications'], ['/settings/pdf', 'admin-t-settings-pdf'],
    // Registration questions' page retired into Event settings' card (Stage 5 addendum, A74): its old address redirects.
    ['/settings/subscription', 'admin-t-settings-subscription'],
    ['/staff-kit', 'admin-t-staff-kit'], ['/summary', 'admin-t-summary'], ['/venues', 'admin-t-venues'],
  ].map(([sub, id]) => ({ id, area: 'tournaments', session: 'orgOwner', ready: 'h1',
    // The Schedule opens on the day (it remembers nothing between visits) — stated, a no-op when fresh.
    ...(id === 'admin-t-schedule' ? { interact: (p) => pickTournamentScheduleView(p, 'Day') } : {}),
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments${sub}?tournamentId=${c.tournamentId}` })),
  // Plan & subscription's "See what … includes" panel (Admin Design Continuity slice 6 restyled it with
  // the page — every plan but Club renders the legacy billing page, on the kit).
  { id: 'admin-t-settings-subscription-panel', area: 'tournaments', session: 'orgOwner', ready: 'h1',
    interact: async (p) => {
      await p.getByRole('button', { name: /^See what .+ includes$/ }).first().click();
      await p.getByRole('dialog', { name: /plan details$/ }).waitFor({ state: 'visible', timeout: 15_000 });
    },
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments/settings/subscription?tournamentId=${c.tournamentId}` },
  // ⚖ Chat is paused (2026-10-18, lib/chat-pause.ts): the page redirects to the dashboard, so it is not swept. Restore
  // this entry in the commit that sets CHAT_PAUSED to false (its baseline rows clear at the next full sweep):
  //   { id: 'admin-t-chat', area: 'tournaments', session: 'orgOwner', ready: '[aria-label="Manage room"]',
  //     path: (c) => `/${c.tournOrgSlug}/admin/tournaments/chat?tournamentId=${c.tournamentId}` },
  // The SAME members page as the club's (it re-exports it), so the same unordered list — see
  // `admin-org-members`.
  { id: 'admin-t-settings-members', area: 'tournaments', session: 'orgOwner', ready: 'h1',
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments/settings/members?tournamentId=${c.tournamentId}`,
    identityMask: ['[class*="tableWrap"]'] },
  // The admin's PREVIEW of the public pages — org-branded by ruling (R2). It wears the public frame (the only look since
  // Stage 8 Part 4a), which draws no page heading — the band carries the name — so it waits for the band, as the public
  // tournament screens do.
  { id: 'admin-t-preview', area: 'tournaments', session: 'orgOwner', ready: '[data-public-frame-band]',
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments/preview/${c.tournamentSlug}` },
  { id: 'admin-t-preview-schedule', area: 'tournaments', session: 'orgOwner', ready: '[data-public-frame-band]',
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments/preview/${c.tournamentSlug}/schedule`,
    route: 'app/[orgSlug]/admin/tournaments/preview/[tournamentSlug]/[section]' },
  // The schedule's surfaces behind a control (slice 4c; Stage 3) — see `pickTournamentScheduleView` above. The rain
  // delay is offered only while a scheduled game lies ahead, so its entry pins the clock to the
  // Championship's busiest game day, first thing in the morning.
  ...[
    ['admin-t-schedule-health', openScheduleHealth, '[data-kit-dialog]'],
    ['admin-t-schedule-timeline', (p) => pickTournamentScheduleView(p, 'Timeline')],
    ['admin-t-schedule-playoff-timeline', async (p) => { await pickTournamentScheduleView(p, 'Timeline'); await filterTournamentScheduleStage(p, 'Playoffs'); }],
    ['admin-t-schedule-bracket', (p) => pickTournamentScheduleView(p, 'Bracket')],
    ['admin-t-schedule-bracket-editor', openScheduleBracketEditor],
    ['admin-t-schedule-generator', (p) => openScheduleTool(p, 'Round-robin generator', '[role="dialog"]'), '[role="dialog"]'],
    // The Playoff generator rebuilt on the kit's window (Stage 3 addendum, A61 — 2026-10-12): the old `.modal` is gone,
    // so its selector would have measured the page behind; the opener's wait fails the entry when the window is missing.
    ['admin-t-schedule-playoff-generator', (p) => openScheduleTool(p, 'Playoff generator', '[data-kit-dialog]'), '[data-kit-dialog]'],
    ['admin-t-schedule-add-game', openScheduleAddGame, '[role="dialog"]'],
    // Stage 9: the game-order rule's red line in Add game, and the move sheet held by it (nothing is saved by either).
    ['admin-t-schedule-add-game-order', openScheduleAddPlayoffGame, '[role="dialog"]'],
    ['admin-t-schedule-move-order', openScheduleMoveOutOfOrder, '[role="dialog"]'],
  ].map(([id, interact, scope]) => ({ id, area: 'tournaments', session: 'orgOwner', ready: 'h1', interact,
    ...(scope ? { scope } : {}),
    // The fixture's game day is in the past: pin the page's clock to the morning of it, so its games are still to play
    // (a played game has no move sheet), as the rain delay's entry does.
    ...(id === 'admin-t-schedule-move-order' ? { clock: (c) => `${c.tournamentGameDay}T07:00:00-04:00` } : {}),
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments/schedule?tournamentId=${c.tournamentId}` })),
  { id: 'admin-t-schedule-rain-delay', area: 'tournaments', session: 'orgOwner', ready: 'h1', scope: '[role="dialog"]',
    clock: (c) => `${c.tournamentGameDay}T07:00:00-04:00`,
    interact: (p) => openScheduleTool(p, 'Rain delay', '[role="dialog"]'),
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments/schedule?tournamentId=${c.tournamentId}` },
  // The import sheet, nothing chosen (Stage 5, E10 — Data tools retired): teams from Teams' Tools, games from the
  // schedule's Tools.
  { id: 'admin-t-teams-import', area: 'tournaments', session: 'orgOwner', ready: 'h1', scope: '[role="dialog"]',
    interact: openTeamsImport,
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments/registrations?tournamentId=${c.tournamentId}` },
  { id: 'admin-t-schedule-import', area: 'tournaments', session: 'orgOwner', ready: 'h1', scope: '[role="dialog"]',
    interact: (p) => openScheduleTool(p, 'Import games from a spreadsheet', '[role="dialog"]'),
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments/schedule?tournamentId=${c.tournamentId}` },
  // A club's own tournament, inside the CLUB frame — the tournament screens under the other rail.
  { id: 'admin-club-t-dashboard', area: 'tournaments', session: 'repClubOwner', ready: 'h1',
    path: (c) => `/${c.clubSlug}/admin/tournaments/dashboard?tournamentId=${c.clubTournamentId}` },

  // ── The admin's help guide (fixed dark today by ruling; R4 moves it onto the theme) ──
  ...['', '/accounting', '/coaches', '/exports', '/families', '/house-league', '/org', '/registrations', '/rep-teams', '/tournaments']
    .map((sub) => ({ id: `admin-help${sub.replace('/', '-')}`, area: 'help', session: 'repClubOwner', ready: 'h1',
      path: (c) => `/${c.clubSlug}/admin/help${sub}` })),
  // The "?" side panel, open (slice 5 — see `openHelpDrawer`): the drawer a work page's header opens,
  // here from Results, one of the four tournament screens whose header carries a "?".
  { id: 'admin-help-drawer', area: 'help', session: 'orgOwner', ready: 'h1', interact: openHelpDrawer,
    scope: 'aside[role="dialog"][aria-modal="true"]',
    path: (c) => `/${c.tournOrgSlug}/admin/tournaments/results?tournamentId=${c.tournamentId}` },

  // ── The volunteer screens — an `official` on the Plus org, the clock pinned to the Championship's
  // busiest game day (the scorekeeper shows ONE day; on any other it measures its empty state). ──
  { id: 'guest-scorekeeper', area: 'volunteer', session: 'plusOfficial', ready: 'h1',
    clock: (c) => `${c.tournamentGameDay}T12:00:00-04:00`,
    path: (c) => `/${c.tournOrgSlug}/scorekeeper` },
  // The score SHEET, open — a form over the list (ADC specimen 7). Opening it writes nothing. ⚠ The scope must match
  // the sheet: a scope that matches nothing measures the WHOLE page behind the dim and still reads green.
  { id: 'guest-scorekeeper-sheet', area: 'volunteer', session: 'plusOfficial', ready: 'h1',
    clock: (c) => `${c.tournamentGameDay}T12:00:00-04:00`,
    path: (c) => `/${c.tournOrgSlug}/scorekeeper`, interact: openScoreSheet, scope: '[role="dialog"][aria-modal="true"]' },
  { id: 'guest-check-in', area: 'volunteer', session: 'plusOfficial', ready: 'h1',
    clock: (c) => `${c.tournamentGameDay}T12:00:00-04:00`,
    path: (c) => `/${c.tournOrgSlug}/check-in` },
  // Slice 5's three unseen surfaces (see `openVolunteerAccount`): the Account sheet (at 361 and 768 — above 900 there is no
  // bottom bar and the entry measures the page) and the gate's team sheet.
  { id: 'guest-scorekeeper-account', area: 'volunteer', session: 'plusOfficial', ready: 'h1',
    clock: (c) => `${c.tournamentGameDay}T12:00:00-04:00`,
    path: (c) => `/${c.tournOrgSlug}/scorekeeper`, interact: openVolunteerAccount, scope: '[role="dialog"][aria-label="Account"]' },
  { id: 'guest-check-in-account', area: 'volunteer', session: 'plusOfficial', ready: 'h1',
    clock: (c) => `${c.tournamentGameDay}T12:00:00-04:00`,
    path: (c) => `/${c.tournOrgSlug}/check-in`, interact: openVolunteerAccount, scope: '[role="dialog"][aria-label="Account"]' },
  // The camp instructor's My sessions and its Account sheet (Staff on a phone S1-A, 2026-12-24). ⚠ Camps are HELD
  // (lib/camps-open.ts): only `next dev` on the dev database serves the page; staging and production answer "not found", so a sweep
  // there takes both out by name (`onlyWhereServed`) and never asks for the instructor's session.
  { id: 'guest-instructor', area: 'volunteer', session: 'campInstructor', ready: 'h1',
    path: (c) => `/${c.clubSlug}/instructor`,
    onlyWhereServed: 'Camps are held on every production build (lib/camps-open.ts); there My sessions is "not found" by design' },
  { id: 'guest-instructor-account', area: 'volunteer', session: 'campInstructor', ready: 'h1',
    path: (c) => `/${c.clubSlug}/instructor`, interact: openVolunteerAccount, scope: '[role="dialog"][aria-label="Account"]',
    onlyWhereServed: 'Camps are held on every production build (lib/camps-open.ts); there My sessions is "not found" by design' },
  { id: 'guest-check-in-sheet', area: 'volunteer', session: 'plusOfficial', ready: 'h1',
    clock: (c) => `${c.tournamentGameDay}T12:00:00-04:00`,
    path: (c) => `/${c.tournOrgSlug}/check-in`, interact: openGateTeamSheet, scope: '[role="dialog"][aria-modal="true"]' },

  /**
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * THE MARKETING SITE — added 2026-08-21, Owner QA §68.
   *
   * ⚠ THIS WAS THE ONLY PUBLIC SURFACE WITH NO RENDERED GATE AT ALL, and it cost exactly what
   * you would expect: the shared top bar clipped "Get Started" off the right edge of every one
   * of these nine pages, on every phone narrower than 390px, from launch until an owner walk
   * found it by hand. Nothing below the coach portal's door had ever been rendered by a check.
   *
   * ⚠⚠ AND LISTING THEM WOULD NOT HAVE BEEN ENOUGH. Under the six rules that existed on the day
   * §68 was found, all nine of these entries would have swept GREEN — the bar is `position:
   * fixed`, so its overflow never reaches the document and the sideways-scroll rule stayed
   * silent. The rule that catches it (`control-offscreen`) was written in the same unit of work
   * and is the reason these entries are worth having. Adding a surface to this list is only
   * coverage if a rule can see the way that surface breaks.
   *
   * `session: 'anon'` throughout, deliberately — a marketing page read while signed IN is a
   * different bar (Account / Open app →), and it is measured by the header's own unit
   * measurements rather than here, because a signed-in session on a billboard is the rare case.
   *
   * These eight are the whole public marketing surface: the homepage, the four persona pages,
   * pricing and both pre-sales walkthroughs.
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  { id: 'mkt-home',              session: 'anon', path: () => '/',                                   ready: 'h1', widths: ['320'] },
  { id: 'mkt-pricing',           session: 'anon', path: () => '/pricing',                            ready: 'h1', widths: ['320'] },
  { id: 'mkt-for-coaches',       session: 'anon', path: () => '/for-coaches',                        ready: 'h1', widths: ['320'] },
  { id: 'mkt-for-clubs',         session: 'anon', path: () => '/for-clubs',                          ready: 'h1', widths: ['320'] },
  { id: 'mkt-for-leagues',       session: 'anon', path: () => '/for-leagues',                        ready: 'h1', widths: ['320'] },
  { id: 'mkt-for-tournaments',   session: 'anon', path: () => '/for-tournament-organizers',          ready: 'h1', widths: ['320'] },
  { id: 'mkt-walkthrough-coach', session: 'anon', path: () => '/for-coaches/walkthrough',            ready: 'h1', widths: ['320'] },
  { id: 'mkt-walkthrough-tourn', session: 'anon', path: () => '/for-tournament-organizers/walkthrough', ready: 'h1', widths: ['320'] },
  // The legal pages (GST/HST Stage 6 step 6.2): marketing ground, dark until step 6.7 — measured only where LEGAL_PAGES_PREVIEW is on (dev);
  // anywhere else the route answers 'not found' and the entry measures that screen instead.
  // ⚠ `onlyWhereServed` (Release process hardening, Stage 1A, 2026-11-15): on staging they 404 by design, so the sweep's
  // first minute takes them out of the run BY NAME and lists them on every run, rather than failing every release on a
  // switch this list does not own. When the switch is on, they are swept like any other screen.
  { id: 'mkt-legal-terms',       session: 'anon', path: () => '/legal/terms',                        ready: 'h1', widths: ['320'], route: 'app/legal/terms/page',
    onlyWhereServed: 'the legal pages are dark until GST/HST Stage 6 step 6.7 switches them on; the dev server shows them with LEGAL_PAGES_PREVIEW=true',
    skip: ['tap-floor'], note: 'Long-form prose: its inline links (a section number, an address) sit in running sentences, which WCAG 2.5.8 exempts from the target size. The footer rows and the sign-in line are 44px and are held by legal-links-surfaces-guard.' },
  { id: 'mkt-legal-privacy',     session: 'anon', path: () => '/legal/privacy',                      ready: 'h1', widths: ['320'], route: 'app/legal/privacy/page',
    onlyWhereServed: 'the legal pages are dark until GST/HST Stage 6 step 6.7 switches them on; the dev server shows them with LEGAL_PAGES_PREVIEW=true',
    skip: ['tap-floor'], note: 'Long-form prose: same reason as the Terms page.' },
  // The public Security page (Board Ready §0c, S3): the legal pages' frame, live only with them.
  { id: 'mkt-security',          session: 'anon', path: () => '/security',                           ready: 'h1', widths: ['320'], route: 'app/security/page',
    onlyWhereServed: 'live only with the legal pages (the same switch); "not found" wherever they are off',
    skip: ['tap-floor'], note: 'Long-form prose like the Terms page: its inline links (the privacy contact, the two held lines) sit in running sentences, which WCAG 2.5.8 exempts. "Read more" is one 44px line per link.' },

  /*
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * A CLUB'S OWN PUBLIC SITE (Club Tier Stage 4b-1 — the club's frame: its bar, its footer, its light ground). Measured
   * here so 4b-1 and every later Stage 4 part (4b-2 reshapes these same pages inside the frame) is held to the rules.
   *
   * `session: 'anon'` — a family reading the club's site, the case it is built for. The addresses are the club
   * fixture's own fixed slugs (scripts/seed-club-fixture.mjs: ORG_SLUG `uat-rep-club`, team `15u-aaa`, whose tryouts are
   * open), named literally because an anonymous entry resolves no admin context — so each names its `route` folder for
   * `--changed` (a literal slug cannot be turned back into `[orgSlug]`). `uat-rep-club` hosts no finished tournament,
   * so Past tournaments is read on `free-test-org`, the dev club the anonymous-public spec uses for it.
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  { id: 'club-home',              session: 'anon', path: () => '/uat-rep-club',                         ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/page' },
  { id: 'club-team',              session: 'anon', path: () => '/uat-rep-club/teams/15u-aaa',            ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/teams/[teamSlug]/page' },
  { id: 'club-tryout',            session: 'anon', path: () => '/uat-rep-club/teams/15u-aaa/tryouts',    ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/teams/[teamSlug]/tryouts' },
  { id: 'club-house-league',      session: 'anon', path: () => '/uat-rep-club/league',                   ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/league' },
  // Club Tier Stage 4f: the Tournaments page took over Past tournaments (whose address now forwards to it). The free club
  // has a finished tournament nobody sealed (the past part); the rep club has a coming one (Current and upcoming).
  { id: 'club-tournaments',       session: 'anon', path: () => '/free-test-org/tournaments',             ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/tournaments' },
  { id: 'club-tournaments-current', session: 'anon', path: () => '/uat-rep-club/tournaments',            ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/tournaments' },
  // Club Tier Stage 4b-2a: the Teams page, and the home's rep-only shape (the navy club, `seed-club-fixture.mjs --rep-only-club`).
  { id: 'club-teams',             session: 'anon', path: () => '/uat-rep-club/teams',                   ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/teams/page' },
  { id: 'club-home-rep-only',     session: 'anon', path: () => '/uat-rep-only',                         ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/page' },
  // Club Tier Stage 4b-2b: tryout season on the navy club (`--rep-only-club` seeds every state from today): the club
  // Tryouts page, an open tryout with its days and Directions, and the not-open-yet, finished and closed tryout pages.
  { id: 'club-tryouts',           session: 'anon', path: () => '/uat-rep-only/tryouts',                 ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/tryouts' },
  { id: 'club-tryout-days',       session: 'anon', path: () => '/uat-rep-only/teams/15u-aaa/tryouts',   ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/teams/[teamSlug]/tryouts' },
  { id: 'club-tryout-not-open',   session: 'anon', path: () => '/uat-rep-only/teams/13u-aaa/tryouts',   ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/teams/[teamSlug]/tryouts' },
  { id: 'club-tryout-finished',   session: 'anon', path: () => '/uat-rep-only/teams/14u-aa/tryouts',    ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/teams/[teamSlug]/tryouts' },
  { id: 'club-tryout-closed',     session: 'anon', path: () => '/uat-rep-only/teams/16u-aa/tryouts',    ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/teams/[teamSlug]/tryouts' },
  // Club Tier Stage 4c-1: the About page (contacts with Copy, documents under headings, a question), on the navy club.
  { id: 'club-about',             session: 'anon', path: () => '/uat-rep-only/about',                   ready: 'h1', widths: ['320'],
    route: 'app/[orgSlug]/about' },

  /*
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * A TOURNAMENT'S PUBLIC PAGES IN THE NEW FRAME (Public tournament pages Stage 1 — the organizer's colour band, the
   * club site's light ground, the pinned tab row). Until Stage 1 no public tournament page had a rendered gate (only the
   * admin's preview of them did). The frame is the only look (Stage 8 deleted the preview switch); `ready` waits for
   * the band, so a page that ever renders without it fails loudly instead of being measured.
   * The organizers are scripts/seed-public-frame-fixtures.mjs's (the Overview's was the retired public demo's Riverdale
   * until 2026-11-25; it is now Cedar Valley, a club in a dark colour, before its event), named literally as
   * the club's are. The layout file under `[tournamentSlug]` wears the frame, so the Overview's `route` is the folder.
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  { id: 'pubt-overview',          session: 'anon', path: () => '/stage2-cedar-valley/winter-warmup',               ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]' },
  // Public tournament pages · Sponsors (§7a): the club tournament with its sponsors strip — seven tiles, one a name only
  // (scripts/seed-club-fixture.mjs --tournament-sponsors). The slug carries the year the fixture was BUILT; rebuild it in a new year.
  { id: 'pubt-overview-sponsors', session: 'anon', path: () => `/uat-rep-club/uat-rep-club-invitational-${new Date().getFullYear()}`, ready: '[aria-labelledby="sponsors"]',
    route: 'app/[orgSlug]/[tournamentSlug]' },
  { id: 'pubt-schedule-pale',     session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/schedule', ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/schedule' },
  // Stage 3: prepare + read back with seed-public-stage3-fixtures.mjs (DEV only). Each entry fails if its state is absent.
  { id: 'pubt-schedule-live', session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/schedule', ready: '[data-public-schedule-ready]',
    route: 'app/[orgSlug]/[tournamentSlug]/schedule',
    interact: async (page) => {
      await page.getByRole('button', { name: 'Playoffs', exact: true }).click();
      await page.locator('[data-public-live-card]').first().waitFor({ state: 'visible' });
    } },
  { id: 'pubt-schedule-many-days', session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/schedule', ready: '[data-public-schedule-ready]',
    route: 'app/[orgSlug]/[tournamentSlug]/schedule',
    interact: async (page) => {
      await page.getByRole('button', { name: 'Pool play', exact: true }).click();
      const days = page.getByRole('group', { name: 'Game day', exact: true });
      await days.locator('[data-today]').waitFor({ state: 'visible' });
      await page.locator('[data-rail]').waitFor({ state: 'visible' });
      await days.getByRole('button', { name: 'All', exact: true }).click();
    } },
  { id: 'pubt-schedule-playoffs', session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/schedule', ready: '[data-public-schedule-ready]',
    route: 'app/[orgSlug]/[tournamentSlug]/schedule',
    interact: async (page) => {
      await page.getByRole('button', { name: 'Playoffs', exact: true }).click();
      const door = page.getByRole('link', { name: /The playoff bracket/ });
      await door.waitFor({ state: 'visible' });
      if (!(await door.getAttribute('href'))?.endsWith('/playoffs')) throw new Error('Schedule bracket door missed Playoffs.');
    } },
  { id: 'pubt-game-live', session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/schedule', ready: '[data-public-schedule-ready]',
    route: 'app/[orgSlug]/[tournamentSlug]/schedule/[gameId]',
    interact: async (page) => {
      await page.getByRole('button', { name: 'Playoffs', exact: true }).click();
      const game = page.locator('[data-public-live-card] a[href*="/fall-classic/schedule/"]').first();
      await game.waitFor({ state: 'visible' });
      await Promise.all([page.waitForURL(/\/schedule\/[0-9a-f-]{36}/), game.click()]);
      await page.locator('[data-public-game][data-state="live"]').waitFor({ state: 'visible' });
    } },
  // One app C4-A (2026-12-30): a game's page is drawn by moment on a phone, so each moment is measured: the live entry above
  // (the score), then before the game, final, and the app's Follow sheet. Reached from the bracket: the fixture script
  // re-creates its games, so no game's id is stable.
  { id: 'pubt-game-before', session: 'anon', path: () => '/stage1-metro-sports/stage4-seeded/playoffs',
    ready: '[data-public-playoffs="upcoming"] [data-bracket-game]', route: 'app/[orgSlug]/[tournamentSlug]/schedule/[gameId]',
    interact: page => openBracketGame(page, 'upcoming') },
  { id: 'pubt-game-final', session: 'anon', path: () => '/stage1-metro-sports/stage4-live/playoffs',
    ready: '[data-public-playoffs] [data-bracket-game]', route: 'app/[orgSlug]/[tournamentSlug]/schedule/[gameId]',
    interact: page => openBracketGame(page, 'final') },
  { id: 'pubt-game-follow-sheet', session: 'anon', path: () => '/stage1-metro-sports/stage4-seeded/playoffs',
    ready: '[data-public-playoffs="upcoming"] [data-bracket-game]', route: 'app/[orgSlug]/[tournamentSlug]/schedule/[gameId]',
    interact: async page => {
      await openBracketGame(page, 'upcoming');
      if (page.viewportSize().width > 640) return; // the row of actions is a phone's: a wider width measures the page itself
      // Follow lives in the app only: the store app's own mark on the page (lib/app-shell.ts) shows it.
      await page.evaluate(() => document.documentElement.setAttribute('data-app-shell', ''));
      await page.locator('[data-game-actions]').getByRole('button', { name: 'Follow', exact: true }).click();
      await page.getByRole('dialog', { name: 'Follow', exact: true }).waitFor({ state: 'visible' });
    } },
  { id: 'pubt-standings-own',     session: 'anon', path: () => '/stage1-metro-sports/spring-showcase/standings',    ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/standings' },
  // Stage 4: dedicated, reversible clones; prepare with seed-public-stage4-fixtures.mjs. Missing states fail closed.
  { id: 'pubt-standings-mid-pool', session: 'anon', path: () => '/stage1-metro-sports/stage4-mid-pool/standings',
    ready: '[data-public-standings="table"]', route: 'app/[orgSlug]/[tournamentSlug]/standings',
    interact: async page => {
      await page.getByText(/left to play/, { exact: false }).first().waitFor({ state: 'visible' });
      await page.getByRole('button', { name: /How the table is ranked/ }).click();
    } },
  { id: 'pubt-standings-playoffs', session: 'anon', path: () => '/stage1-metro-sports/stage4-live/standings',
    ready: '[data-public-standings="table"]', route: 'app/[orgSlug]/[tournamentSlug]/standings',
    interact: async page => { await page.getByRole('link', { name: /The playoff bracket.*championship is live now/ }).waitFor({ state: 'visible' }); } },
  { id: 'pubt-standings-finished', session: 'anon', path: () => '/stage2-pinecrest/harvest-cup/standings',
    ready: '[data-public-standings="table"]', route: 'app/[orgSlug]/[tournamentSlug]/standings',
    interact: async page => {
      const counts = await page.locator('[data-standings-counts]').innerText();
      if (!counts.includes('games final') || counts.includes('left to play')) throw new Error('Finished standings fixture is not final.');
    } },
  { id: 'pubt-playoffs-live', session: 'anon', path: () => '/stage1-metro-sports/stage4-live/playoffs',
    ready: '[data-public-playoffs="live"] [data-public-live-card]', route: 'app/[orgSlug]/[tournamentSlug]/playoffs',
    interact: async page => { await page.getByRole('button', { name: /How seeding works/ }).click(); } },
  { id: 'pubt-playoffs-seeded', session: 'anon', path: () => '/stage1-metro-sports/stage4-seeded/playoffs',
    ready: '[data-public-playoffs="upcoming"] [data-bracket-game]', route: 'app/[orgSlug]/[tournamentSlug]/playoffs',
    interact: async page => {
      if (await page.locator('[data-bracket-game][data-state="final"]').count()) throw new Error('Seeded bracket already has a result.');
    } },
  { id: 'pubt-playoffs-eight', session: 'anon', path: () => '/stage1-metro-sports/stage4-eight/playoffs',
    ready: '[data-public-playoffs="upcoming"] [data-large]', route: 'app/[orgSlug]/[tournamentSlug]/playoffs',
    interact: async page => {
      await page.getByRole('button', { name: 'Full screen', exact: true }).click();
      await page.getByRole('dialog', { name: 'Playoff bracket', exact: true }).waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await page.getByRole('dialog', { name: 'Playoff bracket', exact: true }).waitFor({ state: 'detached' });
      await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
        await page.getByRole('button', { name: 'Fit bracket', exact: true }).click();
        const fit = await page.locator('[data-large]').evaluate(board => {
          const viewport = board.parentElement.getBoundingClientRect();
          const bounds = board.getBoundingClientRect();
          const team = board.querySelector('[data-bracket-game] [class*="gameName"]');
          return { right: bounds.right, edge: viewport.right,
            textSize: parseFloat(getComputedStyle(team).fontSize) * parseFloat(getComputedStyle(board).zoom) };
        });
        if (fit.right > fit.edge + 1 || fit.textSize < 13.9) throw new Error(`Fit bracket must fit the viewport and keep team names readable: ${JSON.stringify(fit)}`);
      await page.getByRole('button', { name: 'Reset bracket zoom', exact: true }).click();
      await page.getByRole('button', { name: /How seeding works/ }).click();
    } },
  { id: 'pubt-schedule-bracket-only', session: 'anon', path: () => '/stage1-metro-sports/stage4-eight/schedule',
    ready: '[data-public-schedule-ready]', route: 'app/[orgSlug]/[tournamentSlug]/schedule',
    interact: async page => {
      const door = page.getByRole('link', { name: /The playoff bracket/ });
      await door.waitFor({ state: 'visible' });
      if (!(await door.getAttribute('href'))?.endsWith('/playoffs')) throw new Error('Bracket-only Schedule door missed Playoffs.');
    } },
  { id: 'pubt-teams-free',        session: 'anon', path: () => '/stage1-northfield/fall-ball/teams',                ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/teams' },
  { id: 'pubt-overview-long',     session: 'anon', path: () => '/stage1-hamilton-wentworth/spring-invitational',    ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/page' },
  // Stage 1 Part 3 (the readable baseline): a game's page, Register while it is open, and the finished free event's
  // Overview. The game is reached the way a family reaches it — the first game on the schedule — because the fixture
  // script re-creates its games, so no game's id is stable.
  { id: 'pubt-game-pale',         session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/schedule', ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/schedule/[gameId]',
    interact: async (page) => {
      const game = page.locator('a[href*="/fall-classic/schedule/"]:visible').first();
      await game.waitFor({ state: 'visible' });
      await Promise.all([page.waitForURL(/\/schedule\/[0-9a-f-]{36}/), game.click()]);
      await page.waitForSelector('[data-public-game]');
    } },
  { id: 'pubt-register-open',     session: 'anon', path: () => '/stage1-hamilton-wentworth/spring-invitational/register', ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/register' },
  { id: 'pubt-overview-after',    session: 'anon', path: () => '/stage1-northfield/fall-ball',                      ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/page' },
  // Stage 1 Part 4 (the readable baseline, B): the pale organizer wherever the page has content, since a pale colour is
  // the hardest for contrast; a team's page is reached as a family reaches it, from the Teams list.
  { id: 'pubt-playoffs-pale',     session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/playoffs', ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/playoffs' },
  { id: 'pubt-team-own',          session: 'anon', path: () => '/stage1-metro-sports/spring-showcase/teams',        ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/teams/[id]',
    interact: async (page) => {
      const team = page.locator('a[href*="/spring-showcase/teams/"]:visible').first();
      if (await team.count()) { await Promise.all([page.waitForURL(/\/teams\/[0-9a-f-]{36}/), team.click()]); await page.waitForSelector('[data-public-frame-band]'); }
    } },
  { id: 'pubt-news-pale',         session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/news',     ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/news' },
  { id: 'pubt-rules-pale',        session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/rules',    ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/rules' },
  // Stage 10 (printable rules): a section opened — the numbered points (3.1, 3.2) in the desk's window and the phone's
  // in-place panel; the closed entry above measures the numbered rows and the download in the note's row. The fixture's
  // sections are all untagged, so a narrowed copy would measure this same page; its states belong to the walk fixtures.
  { id: 'pubt-rules-open',        session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/rules',    ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/rules',
    interact: async (page) => {
      // The first section, whatever the fixture titles it.
      const row = page.locator('section[id^="rule-"] > button').first();
      await row.waitFor({ state: 'visible' });
      await row.click();
      await page.locator('dialog[open] ol, section[id^="rule-"] [data-open="true"] ol').first().waitFor({ state: 'visible' });
    } },
  // Stage 10 (printable rules), Part 3: the NARROWED page — a visitor who picked U13 sees the untagged sections plus U13's, the
  // filter bar, and the download reading "Download U13 rules" (a phone's bare symbol, spoken as "…the U13 rules…"). Part 2 could
  // not measure it: the shared fixtures' sections are all untagged. This needs the walk's fixture
  // (`node .probe/s10-rules-walk-fixture.mjs setup`, dev only), so it is measured only where that event is served.
  { id: 'pubt-rules-narrowed',    session: 'anon', path: () => '/s10walk-club/rules-cup/rules',                       ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/rules',
    onlyWhereServed: 'the Stage 10 walk fixture (s10walk-club) exists on dev only',
    interact: async (page) => {
      // The picker's own memory: the saved-division cookie the Rules page reads on the server (7 days, per organization).
      await page.context().addCookies([{ name: 'fl_agpref_s10walk-club', value: encodeURIComponent('U13'), url: new URL(page.url()).origin }]);
      await page.reload();
      await page.locator('[data-public-frame-band]').waitFor({ state: 'visible' });
      await page.locator('a[href$="/rules/pdf"]').first().waitFor({ state: 'attached' });
    } },
  { id: 'pubt-champions-after',   session: 'anon', path: () => '/stage1-northfield/fall-ball/champions',            ready: '[data-public-frame-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/champions' },
  // Stage 7: the focused page (the team pay page) — the slim band, the page, the short footer. A real pay link is signed
  // with the environment's secret and changes with every walk-fixture reset, so the entry opens a link that does not
  // work: the same focused chrome, the broken-link sentence, on every environment. The paying states were measured on
  // the real links (Stage 7 Part 2, the walk fixture); the ready marker fails loudly if the page is not focused.
  { id: 'pubt-pay-focused',       session: 'anon', path: () => '/stage1-lakeshore-lightning/fall-classic/pay/not-a-real-link', ready: '[data-public-frame-focused-band]',
    route: 'app/[orgSlug]/[tournamentSlug]/pay/[token]' },

  /*
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * SIGN-IN AND THE WAY BACK INTO IT (The first look, Stage 2b). `session: 'anon'`: a signed-in visitor is forwarded
   * before the form renders. The notices are reached by the URL the product itself sends (`reason=`), and the wrong
   * password by a sign-in whose password grant the runner answers itself with Supabase's `invalid_credentials` (the
   * entry runs at every width: real sign-ins would spend the auth service's per-IP limit and, once over it, render the
   * "too many attempts" notice instead and fail as "did not render"). The waiting-account
   * notice is NOT here: it needs an account that never confirmed, and localhost has confirmation off — the Stage 2 walk
   * reaches it on staging. 320 because sign-in is where a link from any phone lands.
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  { id: 'auth-sign-in',              session: 'anon', path: () => '/auth/login',                                ready: 'h1', widths: ['320'],
    route: 'app/(consumer)/auth/login/page' },
  { id: 'auth-sign-in-expired-link', session: 'anon', path: () => '/auth/login?reason=expired-link&next=%2Fdiscover', ready: 'h1', widths: ['320'],
    route: 'app/(consumer)/auth/login/page', note: 'the amber notice above the fields and "Email me a new link" under Sign in' },
  { id: 'auth-sign-in-existing',     session: 'anon', path: () => '/auth/login?reason=account-exists&email=layout-sweep%40example.com', ready: 'h1', widths: ['320'],
    route: 'app/(consumer)/auth/login/page', note: 'the olive hand-off notice, the address filled' },
  { id: 'auth-sign-in-wrong-password', session: 'anon', path: () => '/auth/login', ready: 'h1', widths: ['320'],
    route: 'app/(consumer)/auth/login/page', note: 'the red notice, between the fields and the Forgot row',
    interact: async (page) => {
      await page.route('**/auth/v1/token?grant_type=password*', r => r.fulfill({
        status: 400, contentType: 'application/json',
        body: JSON.stringify({ code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials' }),
      }));
      await page.locator('#login-email').fill('no-account-layout-sweep@example.com');
      await page.locator('#login-password').fill('not-the-password');
      await page.locator('#login-submit').click();
      await page.getByRole('alert').filter({ hasText: 'don’t match' }).waitFor({ timeout: 15_000 });
    } },

  /*
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * THE CONTINUE PAGE, FORGOT AND RESET (The first look, Stage 2c). Anonymous, 320 like sign-in: every one is opened
   * from an email on whatever phone it reached. A broken link has no screen of its own, so the two "broken" entries
   * sweep where it lands (sign-in, and the forgot screen, each with the amber notice), attributed to the page that
   * sent it there. Choose a new password is NOT here: it needs a recovery session from a real reset link — the Stage 2
   * walk reaches it end to end.
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  { id: 'auth-continue',             session: 'anon', path: () => `/auth/signup-confirm?link=${supabaseActionLink('signup')}`, ready: 'text=Confirm my email', widths: ['320'],
    route: 'app/(consumer)/auth/signup-confirm/page' },
  { id: 'auth-continue-broken',      session: 'anon', path: () => '/auth/signup-confirm',         ready: 'text=That link has expired or was already used.', widths: ['320'],
    route: 'app/(consumer)/auth/signup-confirm/page', note: 'lands on sign-in with the amber notice (U3)' },
  { id: 'auth-forgot',               session: 'anon', path: () => '/auth/forgot-password',        ready: 'text=Send me a reset link', widths: ['320'],
    route: 'app/(consumer)/auth/forgot-password/page' },
  { id: 'auth-forgot-sent',          session: 'anon', path: () => '/auth/forgot-password',        ready: 'text=Send me a reset link', widths: ['320'],
    route: 'app/(consumer)/auth/forgot-password/page', note: 'Check your email, a long address in bold, the two ways out on one row',
    interact: async (page) => {
      // Answered here: the route would ask the auth service for a link (and a real address would get an email).
      await page.route('**/api/auth/forgot-password', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
      await page.locator('#forgot-email').fill('a.rather.long.address.for.the.layout.sweep@example-club-name.org');
      await page.getByRole('button', { name: 'Send me a reset link' }).click();
      await page.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 15_000 });
    } },
  { id: 'auth-reset-tap',            session: 'anon', path: () => `/auth/reset-confirm?link=${supabaseActionLink('recovery')}`, ready: 'text=Reset my password', widths: ['320'],
    route: 'app/(consumer)/auth/reset-confirm/page' },
  { id: 'auth-reset-tap-broken',     session: 'anon', path: () => '/auth/reset-confirm',          ready: 'text=That link has expired or was already used.', widths: ['320'],
    route: 'app/(consumer)/auth/reset-confirm/page', note: 'lands on the forgot screen with the amber notice (U4 screen 3)' },

  // ── ACCOUNT › PLANS YOU PAY FOR (Close my account S3-6, 2026-12-14). The coach fixture pays for no team it doesn't own, so
  // this measures the page's frame, heading and empty line (phone stack and desktop rail). The cards need a handed-over paid
  // team, which no fixture has: they are walked by hand (Stage 7 walk list).
  { id: 'account-plans', session: 'coach', path: () => '/account/plans', ready: 'h2:has-text("Plans you pay for")',
    route: 'app/(consumer)/account/plans/page' },

  // ── ONE APP R1 · TODAY AND THE INBOX (Session 1, 2026-12-17). The coach fixture coaches a team with a live season, so Today
  // draws its Next card with attendance and the Inbox its club rows with their senders.
  { id: 'one-app-today', session: 'coach', path: () => '/today', ready: 'h1:has-text("Today")', widths: ['320'],
    route: 'app/(consumer)/today/page' },
  { id: 'one-app-inbox', session: 'coach', path: () => '/inbox', ready: 'h1:has-text("Inbox")', widths: ['320'],
    route: 'app/(consumer)/inbox/page' },
  // C3-D (2026-12-30): the club owner's Inbox, whose long Needs attention list is what the phone's fold is for — as it
  // lands (three rows and "Show all N"), then opened.
  { id: 'one-app-inbox-owner', session: 'repClubOwner', path: () => '/inbox', ready: '[role="button"][aria-haspopup="dialog"]', widths: ['320'],
    route: 'app/(consumer)/inbox/page' },
  { id: 'one-app-inbox-owner-open', session: 'repClubOwner', path: () => '/inbox', ready: '[role="button"][aria-haspopup="dialog"]', widths: ['320'],
    route: 'app/(consumer)/inbox/page',
    interact: async (page) => {
      const more = page.getByRole('button', { name: /^Show all \d+$/ });
      if (await more.count() === 0) return; // a computer never folds
      await more.click();
      await more.waitFor({ state: 'detached', timeout: 10_000 });
    } },
  // Session 3 (2026-12-18): Schedule. The coach fixture's live season draws day bands, booking rows with attendance at the
  // row's end, and the four-week window's Show earlier / Show later. Every width: the computer keeps Today's 720 column.
  { id: 'one-app-schedule', session: 'coach', path: () => '/schedule', ready: 'h1:has-text("Schedule")',
    route: 'app/(consumer)/schedule/page' },
  // C3-A (2026-12-23): the rest of the app's own pages, so the tap floor and the app-floor rule (12px at phone width) reach
  // them. A visitor's Discover, signed-out Scores (the live board and its one "Find a team to follow" door) and an empty
  // All following; the coach's Notification settings (Pause, the workspace switches, the device panel). Every width: a
  // computer keeps its look, and the sweep is what proves it.
  { id: 'one-app-discover', session: 'anon', path: () => '/discover', ready: '[data-app-floor]',
    route: 'app/(consumer)/discover/page' },
  { id: 'one-app-scores-signed-out', session: 'anon', path: () => '/scores', ready: '[data-find-team]',
    route: 'app/(consumer)/scores/page' },
  // C3-B (2026-12-25): a FOLLOWER's Scores — the switch, "Your events" and the games under all four headings. Every fixture's
  // games are dated, and Scores drops a game four weeks on, so the feed's answer is stood in here and never goes stale.
  { id: 'one-app-scores-follower', session: 'anon', path: () => '/scores', ready: '[data-app-floor]',
    route: 'app/(consumer)/scores/page',
    interact: async (page) => {
      await page.route('**/api/consumer/scores', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FOLLOWER_SCORES) }));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.getByRole('heading', { name: 'Your events' }).waitFor({ timeout: 30_000 });
    } },
  { id: 'one-app-following-empty', session: 'anon', path: () => '/following', ready: '[data-find-team]',
    route: 'app/(consumer)/following/page' },
  { id: 'one-app-notifications', session: 'coach', path: () => '/account/notifications', ready: 'h2:has-text("Notification settings")',
    route: 'app/(consumer)/account/notifications/page' },

  // ── ACCOUNT › CLOSE MY ACCOUNT (Stage 4, 2026-12-15). The coach fixture is a head coach on a paid team, so the page draws
  // the paid-team block, What ends and What stays. Nothing is clicked: the Close button would close the fixture's account.
  // The reopen page is measured in its spent state (no token); the ask and done states need a real closed email, walked by hand.
  { id: 'account-close', session: 'coach', path: () => '/account/security/close', ready: 'h2:has-text("Close my account")',
    route: 'app/(consumer)/account/security/close/page' },
  { id: 'auth-reopen-spent', session: 'anon', path: () => '/auth/reopen', ready: 'h1', widths: ['320'],
    route: 'app/(consumer)/auth/reopen/page' },

  // ── THE PUBLIC CLOSE PAGE AND ITS EMAILED LINK (Close my account Stage 5, 2026-12-15; frames 10, 11, 12). The request page
  // and its sent state (the route answered here: a real address would get an email), the tap page with a well-formed link,
  // and the confirm page in the two states a fixture reaches: no session (spent) and a password session (sent to the app).
  // 12a, 12b and 12c need a session an emailed link opened: walked by hand (Stage 7 walk list).
  { id: 'auth-close-request', session: 'anon', path: () => '/auth/close-account', ready: 'text=Send me a link', widths: ['320'],
    route: 'app/(consumer)/auth/close-account/page' },
  { id: 'auth-close-request-sent', session: 'anon', path: () => '/auth/close-account', ready: 'text=Send me a link', widths: ['320'],
    route: 'app/(consumer)/auth/close-account/page', note: 'Check your email, a long address in bold, the two ways out on one row',
    interact: async (page) => {
      await page.route('**/api/account/close-request', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
      await page.locator('#close-email').fill('a.rather.long.address.for.the.layout.sweep@example-club-name.org');
      await page.getByRole('button', { name: 'Send me a link' }).click();
      await page.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 15_000 });
    } },
  { id: 'auth-close-tap', session: 'anon', path: () => `/auth/close-account/open?link=${supabaseActionLink('recovery')}`, ready: 'text=Continue', widths: ['320'],
    route: 'app/(consumer)/auth/close-account/open/page' },
  { id: 'auth-close-confirm-spent', session: 'anon', path: () => '/auth/close-account/confirm', ready: 'h1', widths: ['320'],
    route: 'app/(consumer)/auth/close-account/confirm/page' },
  { id: 'auth-close-confirm-password', session: 'coach', path: () => '/auth/close-account/confirm', ready: 'text=Go to Close account', widths: ['320'],
    route: 'app/(consumer)/auth/close-account/confirm/page', note: 'signed in by password: sent to the in-app close' },

  // ── THE SUPPORT CONSOLE (platform admin) — Stage 1, 2026-10-24: the console took the house look, so its screens inherit the
  // house rules by being listed. The signed-in role is `platformAdmin` (tests/uat/.auth/platform-admin.json). The club record
  // (/platform-admin/orgs/<id>) is NOT listed: the fixture context carries no organization id for it; Stage 2 rebuilds it
  // and lists it then.
  { id: 'platform-orgs',            session: 'platformAdmin', path: () => '/platform-admin/orgs',            ready: 'h1:has-text("Clubs & portals")',
    route: 'app/platform-admin/orgs/page' },
  { id: 'platform-customer-users',  session: 'platformAdmin', path: () => '/platform-admin/customer-users',  ready: 'h1:has-text("People")',
    route: 'app/platform-admin/customer-users/page' },
  { id: 'platform-observability',   session: 'platformAdmin', path: () => '/platform-admin/observability',   ready: 'h1:has-text("Errors")',
    route: 'app/platform-admin/observability/page' },
  { id: 'platform-plans-pricing',   session: 'platformAdmin', path: () => '/platform-admin/plans-pricing',   ready: 'h1:has-text("Plans & pricing")',
    route: 'app/platform-admin/plans-pricing/page' },
];

/**
 * Widths under test. 361 is the narrowest phone the portal supports; 900/640 are its breakpoints.
 *
 * `optIn: true` marks a width swept ONLY on the screens that name it in their own `widths` field.
 * The flag lives on the width entry because that is what it is a fact about — a second exported
 * array would file "is this width universal?" somewhere other than the width.
 *
 * ⚠ 320 IS NOT A UNIVERSAL WIDTH, AND THAT IS THE WHOLE POINT (§68, 2026-08-21). The coach portal
 * declares 361 as the narrowest phone it supports — a coach opens it on their own phone, and that
 * is a supportable line to draw. The public marketing site is read on every phone ever sold,
 * including the 320px iPhone SE 1st gen, so it is held to a stricter floor than the portal is.
 *
 * Sweeping 320 everywhere would have been the easy edit and the wrong one: it drops every coach
 * screen into a width nobody has designed them for, and every finding it produced would land in
 * the baseline as accepted debt on the same day it was invented. That is precisely the "gate that
 * is red everywhere is a gate nobody runs" failure the runner's own header warns about — except
 * worse, because it would arrive pre-silenced.
 */
/*
 * ⚠ 390 IS ON DEMAND, NOT DEFAULT (owner, 2026-11-15, Release process hardening Stage 1A). `onDemand: true` means a
 * width every screen is swept at WHEN IT IS NAMED (`--width=390`), and that no default run includes. The evidence: of
 * the 785 baseline entries ever recorded at 390, every one was also recorded at 361 (2026-11-15), and the half-product
 * run that day found the same 105 findings at both. Both widths sit under every portal breakpoint (640 content, 900
 * shell), and 361 is the narrower, so 390 caught nothing 361 did not, at a quarter of the sweep's cost.
 * ⚠ ITS BASELINE ENTRIES WERE DROPPED (owner ruling 2026-12-17, Release safety): all 781 of them. A default run never
 * prunes a 390 entry, so they only went stale: 641 no longer had a 361 twin (fixed at 361 since, still "accepted" at
 * 390). A `--width=390` run therefore starts from nothing, and every finding it makes reads as NEW: judge each against
 * 361 before accepting it, do not re-accept the lot.
 */
export const WIDTHS = [
  { name: '320', width: 320, height: 780, optIn: true },
  { name: '361', width: 361, height: 780 },
  { name: '390', width: 390, height: 844, onDemand: true },
  { name: '768', width: 768, height: 1024 },
  { name: '1440', width: 1440, height: 900 },
];

/**
 * FIXTURES THAT EXPIRE WITH THE CLOCK, checked in the sweep's first minute (Release process hardening, Stage 1A,
 * 2026-11-15).
 *
 * The public tournament screens above measure states of the CLOCK: a game is live from its start to 2 hours after it,
 * and a bracket is "upcoming" while its next game is ahead. Their fixtures are dated from the moment they were prepared,
 * so they expire. On 2026-11-14, 35 such pairs did not render on staging, and the run spent 2 h 18 min waiting on them.
 * The pages were right: the games had finished days before.
 *
 * Each check reads the page's SERVER-rendered HTML for the state its screens need. (The playoffs page renders its
 * state from the server's clock, so a plain fetch answers it without a browser.) A check runs only when one of its
 * `screens` is in the run. `repair` is the one command that re-dates them all.
 */
const PUBLIC_FIXTURE_REPAIR = 'node scripts/refresh-layout-public-fixtures.mjs   (DEV only; never while a sweep runs)';
export const FIXTURE_CHECKS = [
  { what: 'the Lakeshore Fall Classic has a live semifinal (Stage 3 fixture)',
    path: '/stage1-lakeshore-lightning/fall-classic/playoffs', expect: /data-public-playoffs="live"/,
    screens: ['pubt-schedule-live', 'pubt-schedule-many-days', 'pubt-schedule-playoffs', 'pubt-game-live'], repair: PUBLIC_FIXTURE_REPAIR },
  { what: 'the Metro "live" clone has a live final (Stage 4 fixture)',
    path: '/stage1-metro-sports/stage4-live/playoffs', expect: /data-public-playoffs="live"/,
    screens: ['pubt-standings-playoffs', 'pubt-playoffs-live'], repair: PUBLIC_FIXTURE_REPAIR },
  { what: 'the Metro "seeded" clone has a bracket still to play (Stage 4 fixture)',
    path: '/stage1-metro-sports/stage4-seeded/playoffs', expect: /data-public-playoffs="upcoming"/,
    screens: ['pubt-playoffs-seeded'], repair: PUBLIC_FIXTURE_REPAIR },
  { what: 'the Metro "eight" clone has a bracket still to play (Stage 4 fixture)',
    path: '/stage1-metro-sports/stage4-eight/playoffs', expect: /data-public-playoffs="upcoming"/,
    screens: ['pubt-playoffs-eight', 'pubt-schedule-bracket-only'], repair: PUBLIC_FIXTURE_REPAIR },
];

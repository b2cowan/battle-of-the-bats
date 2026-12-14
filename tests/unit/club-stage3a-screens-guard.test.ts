import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import { closeWarning, unsettledLines } from '../../lib/club-season-words.ts';

/**
 * CLUB TIER STAGE 3a · SESSION 2 — THE SCREENS (built to hub v22; plan §6 Stage 3). Pins the frame, the
 * retirements and the rules the drawings carry, so a later pass cannot quietly undo one:
 *   · Accounting is ONE page with the coach's tab row (Ask 2 option B) — the row PROMOTED, never copied;
 *   · the club's Ledger is the coach's Ledger, on the coach's own controls (Ask 6);
 *   · the old addresses forward before the Rep Teams layout can send a treasurer away;
 *   · the retired pages and shim routes stay gone;
 *   · a row's worded action is olive, and a correction (void, undo, reverse) is never red;
 *   · the coach SAYS sent, with the day, how and the reference (Ask 1).
 */

const ACCT = 'app/[orgSlug]/admin/accounting';
const MONEY = 'components/admin/kit/club/money';

describe('the frame — Accounting is one page with tabs (Ask 2 option B)', () => {
  it('the gate is decided on the server, by the one rule every Accounting route asks', () => {
    const layout = readCode(`${ACCT}/layout.tsx`);
    assert.match(layout, /canOpenModule\(ctx, ctx\.org, 'module_accounting'\)/);
    assert.match(layout, /<AccountingFrame/);
  });
  it('the tab row is the coach\'s, PROMOTED: one component both sides render, its rules out of the portal sheet', () => {
    // Since Admin header bar Phase 2 the row is drawn by the pinned bar (`HubTabBar inBar`), Accounting's frame hands it over.
    assert.match(readCode(`${MONEY}/AccountingFrame.tsx`), /<PlaceFrame place=\{accounting\}>/);
    assert.match(readCode('components/admin/AdminEventHeader.tsx'), /import HubTabBar from '@\/components\/shared\/HubTabBar'/);
    assert.match(readCode('app/[orgSlug]/coaches/teams/[teamId]/accounting/page.tsx'), /import HubTabBar from '@\/components\/shared\/HubTabBar'/);
    assert.ok(!existsSync('components/coaches/CoachTabBar.tsx'), 'the old file is gone, not left as a second copy');
    assert.match(readCode('components/shared/HubTabBar.tsx'), /from '\.\/HubTabBar\.module\.css'/);
    assert.doesNotMatch(readCode('app/[orgSlug]/coaches/coaches.module.css'), /^\.coachTabBtn \{/m, 'the row\'s rules moved, they were not copied');
  });
  it('no create in the page header; a page one level down has no tab row', () => {
    const frame = readCode(`${MONEY}/AccountingFrame.tsx`);
    // No actions (no create in the header): the place hands the bar only its name and tabs (Admin header bar Phase 2), and
    // no fiscal year (A6: the Year pill keeps it).
    const nav = readCode('lib/admin-kit-nav.ts');
    assert.match(nav, /const tabs = accountingTabs\(base, \{ runsRepTeams, hasPayouts \}\);\s*return flatPlace\('accounting', 'Accounting', tabs, placeTabFor\(tabs, pathname\)\);/);
    assert.match(nav, /activeId \? \{ key, title, facts: \[\], tabs, activeId, ariaLabel: title \} : null/);
    assert.doesNotMatch(frame, /AdminPageHeader|actions=|fiscal/i);
    // One level down: the page alone — no header, no tab row — inside the money frame's width (2026-10-07).
    assert.match(frame, /if \(!accounting\) return <div className=\{repKit\.moneyFrame\}>\{children\}<\/div>;/);
  });
});

describe('the Ledger reads like the coach\'s Ledger (Ask 6), on the coach\'s own controls', () => {
  const ledger = readCode(`${ACCT}/ledger/page.tsx`);
  const coach = readCode('app/[orgSlug]/coaches/teams/[teamId]/accounting/expenses/panel.tsx');
  it('the filter pills are the portal\'s, promoted into a shared module', () => {
    for (const c of ['MultiSelectDropdown', 'SingleSelectDropdown', 'DateRangeDropdown']) {
      assert.match(ledger, new RegExp(`import ${c} from '@/components/coaches/${c}'`));
      assert.match(readCode(`components/coaches/${c}.tsx`), /from '\.\.\/shared\/FilterPill\.module\.css'/);
    }
    assert.doesNotMatch(readCode('app/[orgSlug]/coaches/coaches.module.css'), /^\.multiSelectSummary \{/m);
  });
  it('Status opens on Posted + Pending; Date opens on This month (the club\'s difference)', () => {
    assert.match(ledger, /const STATUS_REST: ReadonlySet<string> = new Set\(\['posted', 'pending'\]\);/);
    assert.match(ledger, /restQuiet restSelectionId="thisMonth"/);
    assert.match(ledger, /resolveDateRangePreset\('thisMonth', today, bounds\)/);
  });
  it('the Book pill lists the club\'s own books — a team\'s book is the coaches\' (Ask 5a, C12)', () => {
    assert.match(ledger, /filter\(b => b\.ledger\.entityType !== 'team'\)/);
    assert.match(ledger, /router\.replace\(`\$\{base\}\/teams\/\$\{teamBook\.ledger\.entityId\}`\)/, 'a team book\'s old address forwards to the team');
  });
  it('Item follows Category on BOTH Ledgers, one way, and a ticked item never leaves the list (owner 2026-10-07)', () => {
    // The club's: the window's lines, kept to the picked categories' items, + the ticked ones.
    assert.match(ledger, /lines\.filter\(r => !catSet \|\| \(r\.category !== null && catSet\.has\(r\.category\)\)\)\.map\(r => r\.item\)\.filter\(\(i\): i is string => i !== null\),\s*\.\.\.items,/);
    // The coach's: the same rule over the rows in the dates on screen.
    assert.match(coach, /\.\.\.inDates\s*\.filter\(r => selectedCategories\.size === 0 \|\| \(r\.categoryName != null && selectedCategories\.has\(r\.categoryName\)\)\)\s*\.map\(r => r\.itemName\)\.filter\(\(n\): n is string => !!n\),\s*\.\.\.selectedItems,/);
    // One way: the Category list is never narrowed by the Item filter.
    assert.match(coach, /registerCategoryNames: \[\.\.\.new Set\(\[\s*\.\.\.inDates\.map\(r => r\.categoryName\)\.filter\(\(n\): n is string => !!n\),\s*\.\.\.selectedCategories,\s*\]\)\]/);
    assert.match(ledger, /const categoryNames = sorted\(\[\.\.\.lines\.map\(r => r\.category\)\.filter\(\(c\): c is string => c !== null\), \.\.\.cats\]\);/);
  });
  it('Category and Item offer what is in the dates on screen, on BOTH Ledgers; a ticked word stays listed (owner 2026-10-09)', () => {
    // The club's lists are worked out from the read, and the read IS the window — never every word the book ever
    // used, never every club book's categories.
    assert.match(ledger, /const lines = read\?\.rows \?\? \[\];/);
    const read = readCode('lib/club-ledger-read.ts');
    assert.doesNotMatch(read.slice(read.indexOf('export async function readBook('), read.indexOf('export async function readBookForExport(')), /clubCategories\(/);
    // The coach's: the rows the date window shows (an overdue or undated row shows whatever the window).
    assert.match(coach, /const inDates = \(book\?\.book \?\? \[\]\)\.filter\(r => r\.overdueDays != null \|\| r\.date === null\s*\|\| \(r\.date >= dateRange\.from && r\.date <= dateRange\.to\)\);/);
  });
  it('the club\'s Ledger filters on the screen, as the coach\'s does — a tick never waits on the server (owner 2026-10-09)', () => {
    // The read carries the book and the window only; the search (owner 2026-11-24), then Type, Status, Category and
    // Item narrow it here.
    assert.doesNotMatch(ledger, /params\.(set|append)\('(status|type|category|item)'/);
    assert.match(ledger, /const searched = wanted\.length === 0 \? lines : lines\.filter\(r => ledgerRowMatches\(/);
    assert.match(ledger, /const shown = searched\.filter\(r => statusSet\.has\(r\.status\)/);
    assert.match(ledger, /\}, \[bookId, slug, window_\.from, window_\.to, beginRead\]\);/, 'only a new book or window reads again');
  });
  it('both halves of the filed word show — Category then Item, as on the coach’s Ledger (owner 2026-10-07)', () => {
    assert.match(ledger, /<th scope="col">Category<\/th>\s*<th scope="col">Item<\/th>/);
    assert.match(ledger, /data-label="Category">\{row\.category \?\? ''\}<\/td>\s*<td className=\{moneyKit\.cat\} data-label="Item">\{row\.item \?\? ''\}<\/td>/);
    assert.match(ledger, /label="Item" options=\{itemNames\.map\(/, 'the Item filter lists the items in the window');
  });
  it('the Balance leaves once an entry that moves it is hidden — Type, Category, Item, a search, or Status without Posted (§255); the export holds the whole period', () => {
    assert.match(ledger, /const searching = query\.trim\(\) !== '';/);
    assert.match(ledger, /const showBalance = types\.size === 0 && cats\.size === 0 && items\.size === 0 && !searching && statuses\.has\('posted'\);/);
    assert.match(ledger, /params\.set\('export', '1'\)/);
  });
  it('the coach\'s Ledger holds the same rule: a Status without Actual takes the Balance too (§255)', () => {
    assert.match(readCode('app/[orgSlug]/coaches/teams/[teamId]/accounting/expenses/panel.tsx'),
      /selectedStatus\.size > 0 && !selectedStatus\.has\('actual'\) \? 'x' : '',/);
  });
});

describe('old addresses forward, before the Rep Teams layout can turn a treasurer away', () => {
  const proxy = readCode('proxy.ts');
  it('Cost allocation (and every allocation), Payment requests, and a ledger\'s own address', () => {
    assert.match(proxy, /segments\[2\] === 'rep-teams' && segments\[3\] === 'allocations'/);
    assert.match(proxy, /admin\/accounting\/allocations/);
    assert.match(proxy, /segments\[2\] === 'rep-teams' && segments\[3\] === 'payment-requests'/);
    assert.match(proxy, /url\.searchParams\.set\('book', segments\[4\]\)/);
  });
  it('the notices the club receives open Accounting, on the bill or the request', () => {
    const notify = readCode('lib/club-money-notify.ts');
    // Stage 3d: an allocation is a window on Allocations — the notice carries its address there.
    assert.match(notify, /admin\/accounting\/allocations\?allocation=\$\{allocationId\}\$\{splitId \? `&bill=/);
    assert.match(notify, /admin\/accounting\/payment-requests\$\{requestId \? `\?request=/);
  });
});

describe('what this session retired stays retired', () => {
  it('the old pages, their old look and the shim routes', () => {
    for (const gone of [
      'app/[orgSlug]/admin/rep-teams/allocations/page.tsx',
      'app/[orgSlug]/admin/rep-teams/allocations/[allocationId]/page.tsx',
      'app/[orgSlug]/admin/rep-teams/payment-requests/page.tsx',
      'app/[orgSlug]/admin/accounting/ledger/[ledgerId]/page.tsx',
      'app/[orgSlug]/admin/accounting/accounting.module.css',
      'app/api/admin/rep-teams/upcoming-payables/route.ts',
      'app/api/admin/rep-teams/allocations/send-reminders/route.ts',
      'app/api/admin/rep-teams/payment-requests/route.ts',
      'app/api/admin/rep-teams/payment-requests/[id]/route.ts',
      'app/api/admin/rep-teams/allocations/[allocationId]/splits/[splitId]/installments/[installId]/route.ts',
    ]) assert.ok(!existsSync(gone), `${gone} is retired`);
  });
  it('the Rep Teams board no longer carries the Upcoming bills panel', () => {
    assert.doesNotMatch(readCode('app/[orgSlug]/admin/rep-teams/page.tsx'), /UpcomingPayablesPanel/);
  });
  it('the Accounting overview no longer sends reminder waves (allocation reminders moved; families\' are Stage 5\'s)', () => {
    const overview = readCode(`${ACCT}/page.tsx`);
    assert.doesNotMatch(overview, /send-reminders|send-automated-reminders/);
  });
});

describe('the formatting rulings the windows carry', () => {
  it('a row\'s worded action is olive, never lime (Record received, Confirm received)', () => {
    const bill = readCode(`${MONEY}/BillWindows.tsx`);
    assert.match(bill, /<RowAction onClick=\{\(\) => onRecord\(i, 'receive'\)\}>Record received<\/RowAction>/);
    assert.match(bill, /<RowAction onClick=\{\(\) => onRecord\(i, 'confirm'\)\}>Confirm received<\/RowAction>/);
  });
  it('a correction is never red: void, undo and reverse keep the lines, marked void', () => {
    for (const f of [`${MONEY}/BillWindows.tsx`, `${MONEY}/RequestWindows.tsx`, `${MONEY}/LedgerWindows.tsx`]) {
      assert.doesNotMatch(readCode(f), /btn-danger/, `${f} dresses a correction in red`);
    }
  });
});

describe('the coach says SENT, with the day, how and the reference (Ask 1, specimen 7)', () => {
  const club = readCode('app/[orgSlug]/coaches/teams/[teamId]/accounting/club/panel.tsx');
  it('"We\'ve sent it" opens a window and sends what the club needs to match it', () => {
    assert.match(club, /function SentWindow\(/);
    // Part 3 (ask 76): a team's bill for event tickets also sends the amount the window showed.
    assert.match(club, /body: JSON\.stringify\(\{ sentOn: form\.sentOn, method: form\.method \|\| null, reference: form\.reference\.trim\(\) \|\| null,\s*\.\.\.\(split\.eventBill \? \{ expectCents: split\.eventBill\.uncoveredCents \} : \{\}\) \}\)/);
    assert.doesNotMatch(club, /\bmarkPaid\(/, 'the one-tap "record as paid" is gone');
  });
  it('a stale tap is refused in words and the bill re-reads in place', () => {
    assert.match(club, /async function refusedAsStale\([^\n]*\) \{\s*setActionError\([^;]+;\s*release\(\);\s*await refreshAfterWrite\(true\);/);
    // Both installment writes (We've sent it, Take it back) route their 409 through it, and a 404 too (a bill that has gone
    // re-reads in place rather than standing on screen: Board Ready P5 S3 part 2b /review).
    assert.equal(club.match(/if \(res\.status === 409 \|\| res\.status === 404\) \{ await refusedAsStale\(data, release\);/g)?.length, 2);
  });
  it('the coach\'s Ledger says a sent payment is waiting for the club, as a chip', () => {
    assert.match(readCode('app/[orgSlug]/coaches/teams/[teamId]/accounting/expenses/panel.tsx'), /r\.waitingOnClub && <> <span className=\{styles\.registerChip\}>\{CLUB_SENT_WAITING_WORD\}<\/span><\/>/);
  });
  it('the payout sheet says the club has been told', () => {
    assert.match(readCode('app/[orgSlug]/coaches/teams/[teamId]/accounting/dues/panel.tsx'), /The club has been told it’s holding up your payout/);
  });
});

describe('the club\'s season window counts what the team owes the club (Ask 5b) — warns, never blocks', () => {
  it('the lines and the close sentence', () => {
    const owed = { installments: 2, amount: 810, sent: 1, requestsWaiting: 1 };
    assert.deepEqual(unsettledLines(null, owed), [
      '2 installments ($810.00) still owed to the club, 1 of them sent and waiting for the club to confirm',
      '1 payment request still waiting on the club',
    ]);
    assert.equal(
      closeWarning({ familiesOwing: 1, familiesWaitingToReturn: 0 }, { installments: 0, amount: 0, sent: 0, requestsWaiting: 2 }),
      '1 family still owes dues, and 2 payment requests are still waiting on the club. You can still close.',
    );
    // All four at once: clauses with their verbs, one comma before the last "and" (/review, 10-01).
    assert.equal(
      closeWarning({ familiesOwing: 3, familiesWaitingToReturn: 1 }, owed),
      '3 families still owe dues, money is waiting to go back to 1 family, 2 installments ($810.00) are still owed to the club, and 1 payment request is still waiting on the club. You can still close.',
    );
    assert.equal(closeWarning(null, null), null);
  });
});

describe('one admin button size, the portal’s (owner, 2026-10-01, option A)', () => {
  const css = readCode('app/globals.css');
  it('every admin button takes the one control height and the portal’s padding, at a weight a screen module can still override', () => {
    assert.match(css, /:where\(\[data-admin-kit\]\) \.btn:where\(:not\(\[data-public-preview\] \*\)\) \{\s*min-height: var\(--admin-control-h\);\s*padding: 0\.45rem 0\.9rem;/);
    // The former compact button no longer shrinks its type (it was the support step on the tournament screens and Export).
    const dataRule = css.match(/\[data-admin-kit\] \.btn-data:where\(:not\(\[data-public-preview\] \*\)\) \{[^}]*\}/)?.[0] ?? '';
    assert.ok(dataRule, 'the kit .btn-data rule exists');
    assert.doesNotMatch(dataRule, /font-size/, '.btn-data is the one size, not the support step');
    assert.doesNotMatch(css, /\[data-admin-kit\] \.btn-xs[^{]*\{[^}]*font-size: var\(--type-support\)/);
  });
  // ⚖ The HEIGHT is superseded (owner, 2026-10-03, "One control height"): the 10-01 38px rested on "the portal's
  // buttons are ~38", which measured 33.4 (white) and 31.4 (lime). One number now holds across the product.
  it('one control height, the portal’s button: 34px on a computer, 44 at 768px and below, 38 in comfortable density above it', () => {
    const root = css.match(/--admin-row-pad-y:\s*0\.38rem;[\s\S]*?--admin-control-h:\s*(\d+)px;/)?.[1];
    assert.equal(root, '38', 'the base value is what the two width blocks leave: comfortable density above 768');
    assert.match(css, /\[data-density="comfortable"\] \{[^}]*--admin-control-h:\s*38px;/);
    assert.match(css, /@media \(min-width: 769px\) \{\s*:root:not\(\[data-density="comfortable"\]\) \{ --admin-control-h: 34px; \}/);
    // Owner, 2026-11-25: the tap floor on a phone and a tablet, in either density.
    assert.match(css, /@media \(max-width: 768px\) \{\s*:root,\s*\[data-density="comfortable"\] \{ --admin-control-h: 44px; \}/);
    // The coaches portal keeps 38. The admin wears the coaches theme marker too, so the exception excludes the admin kit.
    assert.match(css, /\[data-coach-warm-enabled\]:not\(\[data-admin-kit\], \[data-admin-kit\] \*\),\s*\[data-coach-window\]:not\(\[data-admin-kit\] \*\) \{ --admin-control-h: 38px; \}/);
  });
  it('the portal’s buttons take the same 34px on a computer, at no weight, so the lime and white match and any sized variant still wins', () => {
    const coach = readCode('app/[orgSlug]/coaches/coaches.module.css');
    const menu = readCode('components/coaches/CoachToolbarMenu.module.css');
    assert.match(coach, /@media \(min-width: 769px\) \{\s*:where\(\.btnPrimary:not\(\.compactAction\), \.btnSecondary:not\(\.compactAction\)\) \{ min-height: 34px; \}/);
    assert.match(menu, /@media \(min-width: 769px\) \{\s*:where\(\.trigger:not\(\.triggerChip\):not\(\.triggerGlyph\)\) \{ min-height: 34px; \}/);
  });
  it('a tournament toolbar control reads the shared height instead of a hand-written 38', () => {
    const T = 'app/[orgSlug]/admin/tournaments';
    for (const f of ['communication/communication.module.css', 'settings/settings-access.module.css']) {
      assert.doesNotMatch(readCode(`${T}/${f}`), /min-height:\s*38px/, f);
    }
    // One named exception, not a control: the Results lens pill is a chip — chips keep their own height (ruling 3).
    // (Teams' health issues were a list row with a 38px height; they live in Registration health's window now.)
    assert.doesNotMatch(readCode(`${T}/registrations/teams-admin.module.css`), /min-height:\s*38px/, 'teams-admin');
    const results = readCode(`${T}/results/results-admin.module.css`).replace('.lensPill { min-height: 38px; }', '');
    assert.doesNotMatch(results, /min-height:\s*38px/, 'results-admin');
  });
  it('the Ledger’s Payees door sits behind Tools, never a toolbar button and never olive text (Ledger Parity D6)', () => {
    // ⚖ Superseded 2026-10-02: the white Payees button (10-01) moved into Tools with Transfer — a rare tool goes
    // behind one menu on both Ledgers. Still never olive text: that is a card-foot door.
    const ledger = readCode(`${ACCT}/ledger/page.tsx`);
    assert.match(ledger, /<CoachToolbarMenu label="Tools"/);
    // ⚖ Stage 3d (Ask 1): Payees is a WINDOW over the Ledger, opened from Tools like Transfer — it leaves nothing, so it
    // is a row that opens a window, never a link to a page (the Payees page retired; its address forwards here).
    assert.match(ledger, /label="Payees"[\s\S]{0,200}onSelect=\{\(\) => setPayees\(\{ payee: null \}\)\} \/>/);
    assert.match(ledger, /label="Transfer"/);
    assert.doesNotMatch(ledger, /payeesHref/, 'no link to the retired Payees page');
    assert.doesNotMatch(ledger, /className=\{kit\.footLink\}/);
  });
});

describe('Coming due, round 2 (walk S3W3, owner 2026-10-05: CD1–CD4)', () => {
  const allocs = readCode(`${ACCT}/allocations/page.tsx`);
  it('CD1 — the Due window is a pill beside View, in Coming due only, quiet on the 14 days; "Show all" is gone', () => {
    assert.match(allocs, /view === 'coming-due' && \([\s\S]{0,120}<FilterGroup>[\s\S]{0,120}<SingleSelectDropdown\s+restQuiet restValue="soon"\s+label="Due"/);
    assert.doesNotMatch(allocs, /Show all/);
    assert.doesNotMatch(allocs, /showLater/);
  });
  it('CD1 — the export writes the bands the window shows, from the same list the screen draws', () => {
    assert.match(allocs, /body: comingDueBands\(due, dueWindow\)\.flatMap/);
    assert.match(allocs, /comingDueBands\(due, dueWindow\)\.filter\(x => x\.b\.groups\.length > 0\)/);
  });
  it('CD1b — on a phone View stays out of the Filter sheet: only Due is inside the group', () => {
    const group = allocs.slice(allocs.indexOf('<FilterGroup>'), allocs.indexOf('</FilterGroup>'));
    assert.equal((group.match(/<SingleSelectDropdown/g) ?? []).length, 1);
    assert.doesNotMatch(group, /label="View"/);
  });
  it('CD2 — no State column: five columns, and the only chip is how many days late', () => {
    assert.match(allocs, /<td colSpan=\{5\}>\{label\}<\/td>/);
    assert.doesNotMatch(allocs, /Sent · confirm/);
    assert.doesNotMatch(allocs, /tone="warn"/);
  });
  it('CD3 — the head coach sits under the team; the sent note does not repeat the head coach', () => {
    assert.match(allocs, /\{r\.teamCaption && <span className=\{repKit\.cellSub\}>\{r\.teamCaption\}<\/span>\}/);
    assert.match(allocs, /t\.sentBy && t\.sentBy !== t\.headCoach \? `\$\{t\.sentBy\} sent it/);
    // The phone's one caption has no head-coach line to lean on, so in the Sent band it always names the sender. Since ask 74
    // (Board Ready Stage 5 Part 5 Session 3 part 2, ruled 2026-12-11) it reads "{what}, {sender} sent it {day}" and the
    // amount sits on the right of every phone row.
    assert.match(allocs, /phoneCaption: band === 'sent' \? `\$\{inst\(g\)\}, \$\{phoneSent\(t\)\}`/);
    assert.match(allocs, /return t\.sentBy \? `\$\{t\.sentBy\} sent it \$\{when\}` : `sent \$\{when\}`;/);
    assert.match(allocs, /caption=\{r\.phoneCaption\} trail=\{money\(r\.amount\)\}/);
  });
  it('CD4 — By allocation carries no note explaining how its rows open', () => {
    assert.doesNotMatch(allocs, />A row opens its allocation from anywhere on it/);
  });
});

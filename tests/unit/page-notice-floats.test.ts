/**
 * THE NOTICE FLOATS (owner 2026-12-22). The product's one notice line — "Invite sent to Alex.", "Added", a refused
 * save — is pinned to the bottom of the screen on a page, so a press low on a long page is answered where the reader
 * is. It had been a line in the page's flow that every screen mounted at its top: a scrolled reader never saw it.
 * Errors float too and stay until closed; a success fades.
 *
 * It stays where it is mounted only inside a window (KitDialog, RoomShell — the window says so, so a new window never
 * has to remember) or when a caller marks it `inline`: a card's own error, or a standing "couldn't read" line. That
 * list is closed here, so a new "what just happened" notice cannot quietly opt back into the top of the page.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createElement, type ComponentType, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { billingTestLoader } from './_billing-test-loader.ts';
import { readCode } from './_source-code.ts';

type Notice = { tone: 'good' | 'bad' | 'news'; text: string; stay?: boolean; action?: { label: string; run: () => void } };
const mod = billingTestLoader()('components/shared/PageNotice.tsx') as {
  default: ComponentType<{ notice: Notice; inline?: boolean }>;
  NoticeWindowScope: ComponentType<{ children: ReactNode }>;
  NoticeCornerScope: ComponentType<{ children: ReactNode }>;
};
const PageNotice = mod.default;
const html = (node: ReturnType<typeof createElement>) => renderToStaticMarkup(node);

describe('where the notice shows', () => {
  it('on a page it floats, with a close button — a success and an error alike', () => {
    for (const tone of ['good', 'bad'] as const) {
      const out = html(createElement(PageNotice, { notice: { tone, text: 'Invite sent to Alex.' } }));
      assert.match(out, /data-page-notice/);
      assert.match(out, /aria-label="Close"/);
      assert.match(out, tone === 'bad' ? /role="alert"/ : /role="status"/);
      assert.match(out, /Invite sent to Alex\./);
    }
  });
  it('inside a window it stays where it is mounted, with no close button', () => {
    const out = html(createElement(mod.NoticeWindowScope, null,
      createElement(PageNotice, { notice: { tone: 'bad', text: 'That email is already a member.' } })));
    assert.doesNotMatch(out, /data-page-notice/);
    assert.doesNotMatch(out, /aria-label="Close"/);
    assert.match(out, /role="alert"/);
  });
  it('at a window\'s corner (KitDialog status) it is the floating card, closed by hand only when it stays', () => {
    const corner = (notice: Notice) => html(createElement(mod.NoticeWindowScope, null,
      createElement(mod.NoticeCornerScope, null, createElement(PageNotice, { notice }))));
    const good = corner({ tone: 'good', text: 'Payment recorded.', action: { label: 'Undo', run: () => {} } });
    assert.match(good, /floating[^"]*corner/);
    assert.match(good, />Undo</);
    assert.doesNotMatch(good, /aria-label="Close"/);
    for (const n of [{ tone: 'bad', text: 'x' }, { tone: 'good', text: 'x', stay: true }] as Notice[]) {
      assert.match(corner(n), /role="alert"[\s\S]*aria-label="Close"/);
    }
    assert.match(readCode('components/shared/PageNotice.module.css'), /\.floating\.corner \{[^}]*position: static[^}]*pointer-events: auto/);
  });
  it('`inline` keeps it in place on a page', () => {
    const out = html(createElement(PageNotice, { notice: { tone: 'bad', text: 'Couldn’t read the teams.' }, inline: true }));
    assert.doesNotMatch(out, /data-page-notice/);
  });
});

describe('the floating face', () => {
  const css = readCode('components/shared/PageNotice.module.css');
  it('is pinned to the screen, centred at a desk, above the bottom bar on a phone, and over the save word', () => {
    const block = css.match(/\n\.floating \{([^}]*)\}/)?.[1] ?? '';
    assert.match(block, /position: fixed/);
    // Centred on the work, past the sidebar; under a coach phone sheet (259/260), over the save word (250).
    assert.match(block, /left: calc\(50% \+ var\(--admin-rail-w, 0px\) \/ 2\)/);
    assert.match(block, /z-index: 258/);
    assert.match(css, /@media \(max-width: 900px\)[\s\S]*?\.floating \{[\s\S]*?var\(--bottom-nav-height, 72px\)/);
    // On a phone the save word shares the foot: while one shows, the notice stands on it.
    // ...unless the bulk-select card is up, which wins (it sits higher).
    assert.match(css, /:global\(body\):has\(\[data-state\]\[data-phase\]:not\(\[data-phase='hidden'\]\)\):not\(:has\(\[data-bulk-float\]\)\) \.floating/);
    assert.match(css, /:global\(body\):has\(\[data-bulk-float\]\) \.floating/);
  });
  it('a success fades on its own; a failure has no timer', () => {
    const src = readCode('components/shared/PageNotice.tsx');
    assert.match(src, /if \(staying \|\| holding\) return;/);
    // One clock: the card's own, which waits while a person is on its action; the page's hook only clears after it.
    assert.match(src, /if \(!floating\.has\(notice\)\) setNotice\(null\)/);
    // The action's own sentence is never wiped by the notice it came from.
    assert.match(src, /onActed\?\.\(\); notice\.action!\.run\(\);/);
    assert.match(src, /const stays = \(n: Notice\) => n\.tone === 'bad' \|\| !!n\.stay;/);
  });
  it('a notice is known by its object, so the same sentence said twice shows twice; a closed one stays closed across redraws', () => {
    const src = readCode('components/shared/PageNotice.tsx');
    // `buzz` (One app C2-C, 2026-12-23) rides along; the key is still the notice's own object.
    assert.match(src, /<FloatingNotice key=\{idOf\(notice\)\} notice=\{notice\} buzz=\{buzz\} corner=\{place === 'corner'\} onDone=\{onDone\} \/>/);
    assert.match(src, /if \(closed \|\| gone\.has\(notice\)\) return null;/);
  });
});

describe('the shared windows say so', () => {
  it('KitDialog wraps the whole window (body, pinned, status, foot) in NoticeWindowScope', () => {
    const src = readCode('components/shared/KitDialog.tsx');
    assert.match(src, /<NoticeWindowScope><KitReasonSlot\.Provider value=\{reason\}>/);
    assert.match(src, /<\/KitReasonSlot\.Provider><\/NoticeWindowScope>/);
    assert.match(src, /<div className=\{styles\.status\}><NoticeCornerScope>\{status\}<\/NoticeCornerScope>/);
  });
  it('RoomShell wraps its body in NoticeWindowScope', () => {
    assert.match(readCode('components/coaches/RoomShell.tsx'), /<NoticeWindowScope>\{children\}<\/NoticeWindowScope>/);
  });
});

/** Every place a notice is marked `inline`: a card's own error beside its control, or a standing "couldn't read" line. */
const INLINE_ALLOWED: Record<string, number> = {
  'components/admin/kit/club/ClubHubKit.tsx': 1,                         // standing: the teams read failed (in its card)
  'app/[orgSlug]/admin/rep-teams/bring-in/page.tsx': 1,                  // standing: the page's read failed
  'components/coaches/CoachStaffPanel.tsx': 1,                           // standing: the staff read failed
  'app/(consumer)/account/notifications/AccountNotificationsClient.tsx': 3, // each card's own error
  'components/notifications/FanAlertsCard.tsx': 1,                       // the card's own error
  'components/consumer/AppearanceCard.tsx': 1,                           // the card's own result, beside its choice
  'components/consumer/HomePersonalization.tsx': 1,                      // beside the hidden-workspaces control
  'components/consumer/TodayClient.tsx': 1,                              // beside the hidden-workspaces control
  'app/(consumer)/account/security/close/CloseAccountClient.tsx': 1,     // just above the two buttons it is about
  'app/[orgSlug]/coaches/link-org/page.tsx': 1,                          // standing: the requests read failed
};

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) sources(full, out);
    else if (name.endsWith('.tsx')) out.push(full);
  }
  return out;
}

describe('the in-place list is closed', () => {
  it('only the listed lines stay in place on a page', () => {
    const root = resolve(import.meta.dirname, '../..');
    const found: Record<string, number> = {};
    for (const file of [...sources(join(root, 'app')), ...sources(join(root, 'components'))]) {
      const n = (readFileSync(file, 'utf8').match(/<PageNotice\b[^>]*\binline\b[^>]*\/>/g) ?? []).length;
      if (n) found[relative(root, file).split('\\').join('/')] = n;
    }
    assert.deepEqual(found, INLINE_ALLOWED,
      'A notice saying what just happened floats. `inline` is for a card\'s own error or a standing "couldn\'t read" line — add it here only for that.');
  });
});

/** Where a notice built at render is fine: inside a window it stays in place and keeps no memory of being closed. */
const BUILT_AT_RENDER_IN_A_WINDOW = new Set([
  'components/admin/kit/club/InviteMemberDialog.tsx',
  'components/admin/kit/club/MakeCoOwnerDialog.tsx',
  'components/admin/kit/club/StepDownDialog.tsx',
  'components/admin/kit/club/ManageMemberDialog.tsx',
  'components/billing/BillingBody.tsx',
  'components/billing/PlanMoveDialog.tsx',
]);

describe('a floating notice is the object the page holds', () => {
  it('no page floats a notice built afresh at render (it would be a new notice every render: never fades, never stays closed)', () => {
    const root = resolve(import.meta.dirname, '../..');
    const offenders: string[] = [];
    for (const file of [...sources(join(root, 'app')), ...sources(join(root, 'components'))]) {
      const rel = relative(root, file).split('\\').join('/');
      if (BUILT_AT_RENDER_IN_A_WINDOW.has(rel)) continue;
      for (const tag of readFileSync(file, 'utf8').match(/<PageNotice\b[^>]*\/>/g) ?? []) {
        if (/notice=\{(\{|refusalNotice\()/.test(tag) && !/\binline\b/.test(tag)) offenders.push(`${rel}: ${tag}`);
      }
    }
    assert.deepEqual(offenders, [], 'Hold the notice in state (useNotice) or memo it, so each one is its own object.');
  });
});

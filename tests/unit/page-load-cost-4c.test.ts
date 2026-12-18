/**
 * THE HUB'S OWN PARTS ARE READ ONLY ON THE HUB (Lighter page loads Stage 4c, owner 2026-12-18; docs/projects/active/
 * PAGE_LOAD_COST_PLAN.md). The club brief is read on every admin page's first load for the rail's pills; three of its parts
 * are drawn only on the hub and cost ~110 of its 156 database requests on uat-rep-club (the payout-held line alone, 99: a
 * season settlement per waiting season). They are read where they are drawn — the figures unchanged, the readers the same.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode } from './_source-code.ts';

describe('Stage 4c — the brief reads the hub-only parts only for the hub', () => {
  const lib = readCode('lib/club-brief.ts');

  it('each hub-only reader sits behind the hub switch; Today keeps its own counts', () => {
    assert.match(lib, /const readHubParts = hubParts && !countsForToday;/);
    assert.match(lib, /const held = readHubParts \? await seasonsHoldingPayout\(/, 'the payout-held line (99 of 156)');
    assert.match(lib, /if \(want\.installmentsDue && \(readHubParts \|\| countsForToday\)\) \{/, 'the installments card; Today’s count');
    assert.match(lib, /if \(readHubParts && canOpenClubSchedules\(/, 'house league’s asks for time');
    assert.match(lib, /\.\.\.\(readHubParts \? \{ hub: true as const \} : \{\}\),/, 'the answer says it carries them');
    // Every reader of the brief outside the route says what it wants: the default is the whole brief.
    assert.match(lib, /\{ countsForToday = false, hubParts = true \} = \{\}/);
  });

  it('the route reads them only when asked, and the provider asks only on the hub', () => {
    assert.match(readCode('app/api/admin/club-brief/route.ts'), /readClubBrief\(ctx, \{ hubParts: new URL\(req\.url\)\.searchParams\.get\('hub'\) === '1' \}\)/);
    const provider = readCode('components/admin/kit/club/ClubBriefProvider.tsx');
    assert.match(provider, /\$\{onHub \? '&hub=1' : ''\}/);
    assert.match(provider, /fetch\(briefUrl\(orgSlug\), \{ cache: 'no-store' \}\)/);
    // Being on the hub is not a reason to read again (an arrival is): the read's triggers are unchanged.
    assert.match(provider, /\}, \[enabled, orgSlug, hubArrivals, nonce\]\);/);
  });

  it('the hub draws only a brief read with its parts, and waits for one on arrival', () => {
    const hub = readCode('components/admin/kit/club/ClubHubKit.tsx');
    // A failed hub read still draws the lighter brief under the "didn't load" notice, as a stale brief always was (/review).
    assert.match(hub, /const brief = briefRead\.brief\?\.hub \|\| briefRead\.status === 'error' \? briefRead\.brief : null;/);
    assert.match(hub, /const status = briefRead\.brief && !briefRead\.brief\.hub && briefRead\.status === 'ready' \? 'loading' : briefRead\.status;/);
  });
});

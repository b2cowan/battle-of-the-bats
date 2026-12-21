/**
 * Club Website loose ends, Session A (2026-12-21; plan CLUB_WEBSITE_ENHANCEMENTS_PLAN.md §9 items 3912, 3987, 4010):
 * the public pages tell the truth about freshness. The shared tournament check's back-off and take-down are pinned in
 * club-website-stage6c-check.test.ts beside the rest of that check; this file holds the other parts.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { billingTestLoader as componentLoader } from './_billing-test-loader.ts';
import { readCode } from './_source-code.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

describe('the club home moves to the next day (3912 part 3, 4010)', () => {
  const mod = componentLoader({})('lib/hooks/useClubGamesCheck.ts') as {
    nextClubDayMs: (today: string) => number | null; CHECK_GIVES_UP_MS: number;
  };
  it('the turn is the start of the next club day, across a month end', () => {
    assert.equal(mod.nextClubDayMs('2026-12-21'), Date.parse(zonedWallClockToUtc('2026-12-22', '00:00')!));
    assert.equal(mod.nextClubDayMs('2026-12-31'), Date.parse(zonedWallClockToUtc('2027-01-01', '00:00')!));
  });
  it('the check reads once when the day turns, even on a day with no games, and the home passes its day', () => {
    const code = readCode('lib/hooks/useClubGamesCheck.ts');
    assert.match(code, /const dayTurned = turnMs !== null && now >= turnMs && seenAsOf\.current < turnMs;/);
    assert.match(code, /if \(!checkWindow && !dayTurned\) return;/);
    assert.match(code, /\{ enabled: !!checkWindow \|\| turnMs !== null \}/, 'the poll runs on a day with no window too');
    assert.match(readCode('components/public/ClubGamesPart.tsx'), /today: read\?\.today, onRead/);
  });
  it('a host slower than the 15-second tick still lands an answer: one check waits 30 seconds, never two at once', () => {
    assert.equal(mod.CHECK_GIVES_UP_MS, 30_000);
    const code = readCode('lib/hooks/useClubGamesCheck.ts');
    assert.match(code, /AbortSignal\.timeout\(CHECK_GIVES_UP_MS\)/);
    assert.match(code, /if \(busy\.current\) return;/);
  });
});

describe('the house league schedule opens on a division that has games (3912 part 4)', () => {
  const { landingDivision } = componentLoader({ './supabase-admin': { supabaseAdmin: {} } })('lib/league-game-changes-server.ts') as {
    landingDivision: (d: { id: string }[], g: { games: { divisionId: string }[]; published: Set<string> }, asked?: string | null) => { id: string } | null;
  };
  const divisions = [{ id: 'draft' }, { id: 'empty' }, { id: 'games' }];
  const read = { games: [{ divisionId: 'games' }], published: new Set(['empty', 'games']) };
  it('the one asked for, whatever it holds', () => {
    assert.equal(landingDivision(divisions, read, 'draft')?.id, 'draft');
  });
  it('else the first published division with games, not the first division', () => {
    assert.equal(landingDivision(divisions, read)?.id, 'games');
    assert.equal(landingDivision(divisions, read, 'not-a-division')?.id, 'games');
  });
  it('else the first published; else the first; none for a season with no divisions', () => {
    assert.equal(landingDivision(divisions, { games: [], published: new Set(['empty']) })?.id, 'empty');
    assert.equal(landingDivision(divisions, { games: [], published: new Set() })?.id, 'draft');
    assert.equal(landingDivision([], read), null);
  });
  it('the page asks it, with the games read first', () => {
    const page = readCode('app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx');
    assert.match(page, /landingDivision\(divisions, seasonGames, divisionIdParam\)/);
    assert.doesNotMatch(page, /divisions\[0\] \?\? null/);
  });
});

describe('a rep team\'s copied tournament game stays current on its public page (3987)', () => {
  it('the families\' and visitors\' team read brings the copy up to date first, as the coach\'s events read does', () => {
    const code = readCode('lib/family-view.ts');
    const sync = code.indexOf('await syncTournamentGameMirrorSafely({');
    const events = code.indexOf(".from('rep_team_events')\n    .select(EVENT_COLUMNS)");
    assert.ok(sync > 0, 'the team read syncs');
    assert.ok(events > sync, 'before the events are read');
    assert.match(code, /programYearId: year\.id, programYearCreatedAt: year\.created_at, orgId: org\.id/);
  });
});
